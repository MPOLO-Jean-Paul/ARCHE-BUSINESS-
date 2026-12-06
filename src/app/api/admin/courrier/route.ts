import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { actorRate } from "@/lib/actor-rate";
import { current, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailAvailable, mailBody, mailSubject, processMailSafely, sendMailTest } from "@/lib/mail";
import { mailKinds } from "@/lib/mail-types";
import { BodyError, readJsonText } from "@/lib/request-body";

const payload = z.discriminatedUnion("action", [
  z.object({ action: z.literal("template"), kind: z.enum(mailKinds), enabled: z.boolean(), subject: mailSubject, body: mailBody }),
  z.object({ action: z.literal("reply"), target: z.enum(["quote", "partner"]), id: z.uuid(), requestKey: z.uuid(), subject: mailSubject, body: mailBody }),
  z.object({ action: z.literal("process") }),
  z.object({ action: z.literal("test") }),
  z.object({ action: z.literal("whatsapp-received"), target: z.enum(["quote", "partner"]), id: z.uuid() }),
]);
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  const user = await current();
  if (!user) return reply({ error: "Connexion requise." }, 401);
  if (!user.mfa) return reply({ error: "Double authentification requise." }, 403);
  try {
    const parsed = payload.safeParse(JSON.parse(await readJsonText(request, 15000)));
    if (!parsed.success) return reply({ error: "Vérifiez le sujet et le contenu du message." }, 400);
    const data = parsed.data;
    const admin = user.role === "admin";
    if (!admin && (!(data.action === "reply" || data.action === "whatsapp-received") || data.target !== "quote")) return reply({ error: "Action réservée à l’administration." }, 403);
    const testing = data.action === "test";
    if (!await actorRate(`courrier:${data.action}`, user, testing ? 1 : 8, testing ? 3 : 48)) return reply({ error: "Trop d’actions. Réessayez plus tard." }, 429);
    if (testing) {
      if (!await sendMailTest()) return reply({ error: "La messagerie n’est pas configurée." }, 503);
      await db().execute(sql`insert into audit(actor,action,entity,volume) values(${user.id},'courrier:test','messagerie',1)`);
      return reply({ ok: true });
    }
    if (data.action === "template") {
      await db().transaction(async transaction => {
        await transaction.execute(sql`insert into mail_templates(kind,enabled,subject,body) values(${data.kind},${data.enabled},${data.subject},${data.body})
          on conflict(kind) do update set enabled=excluded.enabled,subject=excluded.subject,body=excluded.body`);
        await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'courrier:modèle',${data.kind})`);
      });
      return reply({ ok: true });
    }
    if (data.action === "process") {
      if (!mailAvailable()) return reply({ error: "L’envoi d’e-mails est indisponible." }, 503);
      await db().transaction(async transaction => {
        await transaction.execute(sql`update mail_outbox set status='review' where status='sending' and attempted_at<now()-interval '5 minutes'`);
        await transaction.execute(sql`update mail_outbox m set status='cancelled' where m.status in ('pending','failed') and m.kind='confirmation'
          and not exists(select 1 from news_subscribers s where s.id=m.subscriber_id and s.confirm_expires_at>now() and s.confirmed_at is null and m.message_key='confirm:'||s.confirm_hash)`);
        await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'courrier:traiter','file d’envoi')`);
      });
      after(() => processMailSafely({ retry: true }));
      return reply({ ok: true }, 202);
    }
    if (data.action === "whatsapp-received") {
      const found = await db().transaction(async transaction => {
        const [row] = data.target === "quote"
          ? await transaction.execute(sql`select whatsapp_received_at from quotes where id=${data.id} and source='whatsapp' and (${admin} or agent_id=${user.id}) for update`)
          : await transaction.execute(sql`select whatsapp_received_at from partner_applications where id=${data.id} and source='whatsapp' for update`);
        if (!row) return false;
        if (!row.whatsapp_received_at) {
          if (data.target === "quote") await transaction.execute(sql`update quotes set whatsapp_received_at=now(),updated_at=now() where id=${data.id}`);
          else await transaction.execute(sql`update partner_applications set whatsapp_received_at=now() where id=${data.id}`);
          await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'whatsapp:réception confirmée',${data.id})`);
        }
        return true;
      });
      return found ? reply({ ok: true }) : reply({ error: "Demande WhatsApp introuvable." }, 404);
    }
    const record = await db().transaction(async transaction => {
      const [target] = data.target === "quote"
        ? await transaction.execute(sql`select data->>'email' as email from quotes where id=${data.id} and (${admin} or agent_id=${user.id}) for update`)
        : await transaction.execute(sql`select email from partner_applications where id=${data.id} for update`);
      if (!target) return { status: 404 } as const;
      const address = z.email().max(150).safeParse(target.email);
      if (!address.success) return { status: 400 } as const;
      const recipient = address.data.toLowerCase();
      const key = `reponse:${user.id}:${data.requestKey}`;
      const quoteId = data.target === "quote" ? data.id : null;
      const applicationId = data.target === "partner" ? data.id : null;
      const [inserted] = await transaction.execute(sql`insert into mail_outbox(message_key,kind,recipient,subject,body,quote_id,application_id)
        values(${key},'reponse',${recipient},${data.subject},${data.body},${quoteId},${applicationId}) on conflict(message_key) do nothing returning id`);
      if (inserted) {
        await transaction.execute(sql`insert into audit(actor,action,entity,volume) values(${user.id},'courrier:réponse',${data.id},1)`);
        return { status: 201, id: String(inserted.id) } as const;
      }
      const [previous] = await transaction.execute(sql`select id from mail_outbox where message_key=${key} and recipient=${recipient}
        and subject=${data.subject} and body=${data.body} and quote_id is not distinct from ${quoteId}::uuid
        and application_id is not distinct from ${applicationId}::uuid`);
      return previous ? { status: 200, id: String(previous.id) } as const : { status: 409 } as const;
    });
    if (record.status === 404) return reply({ error: "Demande introuvable." }, 404);
    if (record.status === 400) return reply({ error: "Cette demande ne possède pas d’adresse e-mail valide." }, 400);
    if (record.status === 409) return reply({ error: "Référence de réponse en conflit." }, 409);
    if (record.status === 201) after(() => processMailSafely({ id: record.id }));
    return reply({ ok: true, id: record.id }, 202);
  } catch (error) {
    if (error instanceof BodyError) return reply({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return reply({ error: "Format invalide." }, 400);
    return reply({ error: "Courrier momentanément indisponible." }, 503);
  }
}
