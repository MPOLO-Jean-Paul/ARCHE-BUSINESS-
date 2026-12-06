import "server-only";
import nodemailer from "nodemailer";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { collectsPublicRequests, isolatedRecette } from "./release";
import { publicOrigin } from "./seo";
import type { RequestChannel } from "./request-channels";
import type { MailKind, MailTemplate } from "./mail-types";

type Executor = Pick<ReturnType<typeof db>, "execute">;
export const mailSubject = z.string().trim().min(1).max(160).refine(value => !/[\r\n]/.test(value));
export const mailBody = z.string().trim().min(1).max(3000);
const email = z.email().max(150);
const smtpPorts = new Set(["465", "587", "2525"]);

function mailConfig() {
  if (isolatedRecette()) return { transport: "recette" as const, from: "arche@example.test" };
  const { RESEND_API_KEY, SMTP_HOST, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, SMTP_PORT = "587" } = process.env;
  const from = email.safeParse(MAIL_FROM);
  if (!publicOrigin()?.startsWith("https://") || !from.success) return null;
  if (RESEND_API_KEY?.trim()) return { transport: "resend" as const, from: from.data, key: RESEND_API_KEY.trim() };
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !smtpPorts.has(SMTP_PORT)) return null;
  return { transport: "smtp" as const, from: from.data, host: SMTP_HOST, user: SMTP_USER, password: SMTP_PASSWORD, port: Number(SMTP_PORT) };
}

export function mailAvailable() {
  return collectsPublicRequests() && mailTestAvailable();
}

export function mailTestAvailable() {
  return mailConfig() !== null;
}

export async function sendMailTest() {
  const config = mailConfig();
  if (!config) return false;
  await mailSender(config)({
    id: crypto.randomUUID(), to: config.from,
    subject: "Test de messagerie Arche Business",
    text: "Ce message permet de vérifier la réception des e-mails d’Arche Business.",
  });
  return true;
}

function mailSender(config: NonNullable<ReturnType<typeof mailConfig>>) {
  if (config.transport === "resend") {
    return async (message: { id: string; to: string; subject: string; text: string }) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `arche/${message.id}`,
        },
        body: JSON.stringify({
          from: `Arche Business <${config.from}>`, to: [message.to], subject: message.subject, text: message.text,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw Error("Envoi HTTPS refusé.");
      const result = z.object({ id: z.string().min(1) }).safeParse(await response.json());
      if (!result.success) throw Error("Envoi HTTPS non confirmé.");
    };
  }
  const smtp = config.transport === "recette" ? nodemailer.createTransport({ jsonTransport: true }) : nodemailer.createTransport({
    host: config.host, port: config.port, secure: config.port === 465, requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 4500, greetingTimeout: 4500, socketTimeout: 7000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  return async (message: { id: string; to: string; subject: string; text: string }) => {
    await smtp.sendMail({
      from: { name: "Arche Business", address: config.from }, to: { name: "", address: message.to },
      subject: message.subject, text: message.text,
      messageId: `<arche-${message.id}@${config.from.split("@")[1]}>`,
    });
  };
}

export async function mailTemplates(): Promise<MailTemplate[]> {
  const rows = await db().execute(sql`select kind, enabled, subject, body from mail_templates order by kind`);
  return rows.map(row => ({ kind: row.kind as MailKind, enabled: Boolean(row.enabled), subject: String(row.subject), body: String(row.body) }));
}

export async function enqueueReceipt(transaction: Executor, input: {
  kind: MailKind; id: string; recipient: string | undefined; reference: string;
}) {
  if (!email.safeParse(input.recipient).success) return null;
  const [template] = await transaction.execute(sql`select subject,body from mail_templates where kind=${input.kind} and enabled`);
  if (!template) return null;
  const render = (value: unknown) => String(value).replaceAll("{{reference}}", input.reference);
  const [queued] = await transaction.execute(sql`
    insert into mail_outbox(message_key,kind,recipient,subject,body,quote_id,application_id)
    values(${`accuse:${input.kind}:${input.id}`},'accuse',${input.recipient!.toLowerCase()},${render(template.subject)},${render(template.body)},
    ${input.kind === "partenariat" ? null : input.id},${input.kind === "partenariat" ? input.id : null})
    on conflict(message_key) do nothing returning id`);
  return queued ? String(queued.id) : null;
}

export async function enqueueAdminAlert(transaction: Executor, input: {
  kind: MailKind; id: string; channel: RequestChannel; reference: string;
}) {
  const recipient = email.safeParse(process.env.MAIL_ADMIN_NOTIFY_TO);
  const origin = publicOrigin();
  if (!recipient.success || !origin) return null;
  const partner = input.kind === "partenariat";
  const destination = new URL(partner ? "/admin/annuaire#adhesions" : `/admin/demandes?q=${encodeURIComponent(input.reference)}`, origin);
  const channel = input.channel === "whatsapp" ? "Préparée pour WhatsApp. La réception doit être confirmée par l’équipe." : "Enregistrée par le formulaire du site.";
  const body = `Nouvelle demande ${input.kind} ${input.reference}.\n${channel}\n\nConsulter l’administration ${destination}`;
  const [row] = await transaction.execute(sql`insert into mail_outbox(message_key,kind,recipient,subject,body,quote_id,application_id)
    values(${`alerte:${input.kind}:${input.id}`},'alerte',${recipient.data.toLowerCase()},${`Arche Business · Nouvelle demande ${input.reference}`},
    ${body},${partner ? null : input.id},${partner ? input.id : null}) on conflict(message_key) do nothing returning id`);
  return row ? String(row.id) : null;
}

export async function processMail(options: { id?: string; newsId?: string; retry?: boolean } = {}) {
  if (!collectsPublicRequests()) return 0;
  const config = mailConfig();
  if (!config) return 0;
  const send = mailSender(config);
  const filter = options.id ? sql`and m.id=${options.id}` : options.newsId ? sql`and m.news_id=${options.newsId}` : sql``;
  const cap = options.id ? 1 : 8;
  const results = await db().execute(sql`
    with selected as (
      select m.id from mail_outbox m
      where (m.status='pending' or (${!!options.retry} and m.status='failed'))
      and m.attempts<5 ${filter}
      and (m.kind <> 'publication' or (exists(select 1 from news_subscribers s where s.id=m.subscriber_id and s.confirmed_at is not null and s.unsubscribed_at is null)
        and exists(select 1 from news_posts p where p.id=m.news_id and p.published_at is not null)))
      and (m.kind <> 'confirmation' or exists(select 1 from news_subscribers s where s.id=m.subscriber_id
        and s.confirm_expires_at>now() and s.confirmed_at is null and m.message_key='confirm:'||s.confirm_hash))
      order by m.created_at,m.id limit ${cap} for update of m skip locked
    )
    update mail_outbox m set status='sending',attempts=m.attempts+1,attempted_at=now()
    from selected where m.id=selected.id returning m.id,m.recipient,m.subject,m.body,m.kind,m.subscriber_id,m.news_id`);
  let sent = 0;
  for (const row of results) {
    try {
      const recipient = email.parse(row.recipient);
      if (config.transport === "recette" && !recipient.endsWith("@example.test")) throw Error("Adresse fictive requise.");
      // A second check avoids sending a publication withdrawn while a batch was waiting.
      if (row.kind === "publication") {
        const [eligible] = await db().execute(sql`select 1 from news_subscribers s,news_posts p
          where s.id=${row.subscriber_id} and s.confirmed_at is not null and s.unsubscribed_at is null
          and p.id=${row.news_id} and p.published_at is not null`);
        if (!eligible) {
          await db().execute(sql`update mail_outbox set status='cancelled' where id=${row.id} and status='sending'`);
          continue;
        }
      }
      await send({ id: String(row.id), to: recipient, subject: String(row.subject), text: String(row.body) });
    } catch {
      await db().execute(sql`update mail_outbox set status='failed' where id=${row.id} and status='sending'`);
      continue;
    }
    await db().execute(sql`update mail_outbox set status='sent', sent_at=now() where id=${row.id} and status='sending'`);
    sent++;
  }
  return sent;
}

export async function processMailSafely(options?: Parameters<typeof processMail>[0]) {
  try { await processMail(options); } catch { /* The persisted queue remains visible to administrators. */ }
}
