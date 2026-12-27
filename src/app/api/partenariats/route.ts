import { after, NextResponse as N } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth";
import { db, rate } from "@/lib/db";
import { enqueueAdminAlert, enqueueReceipt, processMailSafely } from "@/lib/mail";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { privateRateKey } from "@/lib/privacy-server";
import { collectsPublicRequests } from "@/lib/release";
import { channels } from "@/lib/request-channels";
import { BodyError, readJsonText } from "@/lib/request-body";

const schema = z.object({
  requestKey: z.uuid(), channel: z.enum(channels).optional(), organization: z.string().trim().min(2).max(120), contactName: z.string().trim().min(2).max(100),
  email: z.union([z.literal(""), z.email().max(150)]).optional(), phone: z.string().trim().regex(/^(?:\+[1-9][0-9 ()-]{7,22})?$/).optional(),
  sector: z.string().trim().min(2).max(120), message: z.string().trim().min(10).max(1500),
  consent: z.literal("yes"), websiteCheck: z.literal("").optional(),
}).refine(data => data.channel === "whatsapp" ? Boolean(data.phone) : Boolean(data.email));
const reference = (id: unknown) => `AB-P-${String(id).replaceAll("-", "").toUpperCase()}`;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return N.json({ error: "Origine refusée." }, { status: 403 });
  if (!collectsPublicRequests()) return N.json({ error: "Le formulaire de partenariat est indisponible en aperçu." }, { status: 503 });
  try {
    const parsed = schema.safeParse(JSON.parse(await readJsonText(request, 10000)));
    if (!parsed.success) return N.json({ error: "Vérifiez les champs et votre adresse e-mail." }, { status: 400 });
    const { channel = "site", ...data } = parsed.data;
    const phone = data.phone ? "+" + data.phone.replace(/\D/g, "") : "";
    if (phone && (phone.length < 9 || phone.length > 16)) return N.json({ error: "Numéro international invalide." }, { status: 400 });
    const email = data.email?.toLowerCase() ?? "";
    async function replay() {
      const [previous] = await db().execute(sql`select id,(source=${channel} and email=${email} and phone=${phone} and organization=${data.organization}
        and contact_name=${data.contactName} and sector=${data.sector} and message=${data.message}) as identical
        from partner_applications where request_key=${data.requestKey}`);
      if (!previous) return null;
      return previous.identical === true ? N.json({ ok: true, reference: reference(previous.id) }) : N.json({ error: "Référence de demande en conflit." }, { status: 409 });
    }
    const previous = await replay();
    if (previous) return previous;
    if (!await rate("partner:global", 100, 3600) || (email && !await rate(privateRateKey("partner", email), 5, 3600)) ||
      (phone && !await rate(privateRateKey("partner-phone", phone), 5, 3600))) {
      return N.json({ error: "Trop de demandes, réessayez plus tard." }, {status:429,headers:{"Retry-After":"3600"}});
    }
    const saved = await db().transaction(async transaction => {
      const [row] = await transaction.execute(sql`insert into partner_applications(request_key,organization,contact_name,email,phone,sector,message,privacy_notice_version,source)
        values(${data.requestKey},${data.organization},${data.contactName},${email},${phone},${data.sector},${data.message},${PRIVACY_VERSION},${channel})
        on conflict(request_key) do nothing returning id`);
      if (!row) return null;
      const ref = reference(row.id);
      const mailId = channel === "site" ? await enqueueReceipt(transaction, { kind: "partenariat", id: String(row.id), recipient: email, reference: ref }) : null;
      const alertId = await enqueueAdminAlert(transaction, { kind: "partenariat", id: String(row.id), channel, reference: ref });
      return { ref, mailId, alertId };
    });
    if (!saved) return await replay() ?? N.json({ error: "Référence de demande en conflit." }, { status: 409 });
    for (const id of [saved.mailId, saved.alertId]) if (id) after(() => processMailSafely({ id }));
    return N.json({ ok: true, reference: saved.ref }, { status: 201 });
  } catch (error) {
    if (error instanceof BodyError) return N.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return N.json({ error: "Format de demande invalide." }, { status: 400 });
    return N.json({ error: "Impossible d’enregistrer la demande." }, { status: 503 });
  }
}
