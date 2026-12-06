import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { after, NextResponse as N } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth";
import { db, rate, services } from "@/lib/db";
import { enqueueAdminAlert, enqueueReceipt, processMailSafely } from "@/lib/mail";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { privateRateKey } from "@/lib/privacy-server";
import { collectsPublicRequests } from "@/lib/release";
import { channels } from "@/lib/request-channels";
import { BodyError, readJsonText } from "@/lib/request-body";

const optionalNumber = z.union([z.literal("").transform(() => undefined), z.coerce.number().finite().positive().max(1000000)]).optional();
const schema = z.object({
  requestKey: z.uuid(), channel: z.enum(channels).optional(), kind: z.enum(["devis", "commande"]).optional(),
  name: z.string().trim().min(2).max(100), organization: z.string().max(100).optional(),
  phone: z.string().trim().regex(/^(?:\+[1-9][0-9 ()-]{7,22})?$/).optional(),
  email: z.union([z.literal(""), z.email().max(150)]).optional(), service: z.string().max(50),
  origin: z.string().trim().min(2).max(100), destination: z.string().trim().min(2).max(100),
  weight: optionalNumber, quantity: optionalNumber, length: optionalNumber, width: optionalNumber, height: optionalNumber,
  description: z.string().trim().min(3).max(1000), comment: z.string().max(500).optional(),
  consent: z.literal("yes"), websiteCheck: z.literal("").optional(),
}).refine(data => data.channel === "whatsapp" ? Boolean(data.phone) : Boolean(data.email || (data.phone && data.kind !== "commande")));

export async function POST(request: Request) {
  if (!sameOrigin(request)) return N.json({ error: "Origine refusée." }, { status: 403 });
  if (!collectsPublicRequests()) return N.json({ error: "Formulaire en préparation. Contactez-nous par WhatsApp." }, { status: 503 });
  try {
    const parsed = schema.safeParse(JSON.parse(await readJsonText(request, 20000)));
    if (!parsed.success) return N.json({ error: "Vérifiez les champs et indiquez un e-mail valide ou un numéro international." }, { status: 400 });
    const { channel = "site", ...data } = parsed.data;
    if (data.phone) {
      data.phone = "+" + data.phone.replace(/\D/g, "");
      if (data.phone.length > 16 || data.phone.length < 9) return N.json({ error: "Numéro international invalide." }, { status: 400 });
    }
    const payload = JSON.stringify(data);
    async function replay() {
      const [previous] = await db().execute(sql`select reference,(source=${channel} and data=${payload}::text::jsonb) as identical from quotes where request_key=${data.requestKey}`);
      if (!previous) return null;
      return previous.identical === true ? N.json({ reference: previous.reference }) : N.json({ error: "Référence de demande en conflit." }, { status: 409 });
    }
    const previous = await replay();
    if (previous) return previous;
    if (!await rate("quote:global", 300, 3600) ||
      (data.phone && !await rate(privateRateKey("quote", data.phone), 8, 3600)) ||
      (data.email && !await rate(privateRateKey("quote-email", data.email.toLowerCase()), 5, 3600))) {
      return N.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
    }
    const service = (await services()).find(item => item.id === data.service);
    if (!service || (service.unit === "kg" && (!data.weight || data.weight < (service.minimum ?? 0))) ||
      (service.unit === "piece" && (!data.quantity || !Number.isInteger(data.quantity))) ||
      (service.unit === "cbm" && (!data.length || !data.width || !data.height))) {
      return N.json({ error: "Quantité, poids ou dimensions invalides." }, { status: 400 });
    }
    const reference = "AB-" + randomBytes(8).toString("hex").toUpperCase();
    const saved = await db().transaction(async transaction => {
      const [row] = await transaction.execute(sql`
        insert into quotes(reference,request_key,service_id,data,privacy_notice_version,source)
        select ${reference},${data.requestKey}::uuid,id,${payload}::text::jsonb,${PRIVACY_VERSION},${channel}
        from services where id=${service.id} and active for share on conflict(request_key) do nothing returning id`);
      if (!row) return null;
      const mailId = channel === "site" ? await enqueueReceipt(transaction, { kind: data.kind ?? "devis", id: String(row.id), recipient: data.email, reference }) : null;
      const alertId = await enqueueAdminAlert(transaction, { kind: data.kind ?? "devis", id: String(row.id), channel, reference: reference });
      return { mailId, alertId };
    });
    if (!saved) return await replay() ?? N.json({ error: "Cette prestation n’est plus disponible." }, { status: 400 });
    for (const id of [saved.mailId, saved.alertId]) if (id) after(() => processMailSafely({ id }));
    return N.json({ reference }, { status: 201 });
  } catch (error) {
    if (error instanceof BodyError) return N.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return N.json({ error: "Format de demande invalide." }, { status: 400 });
    return N.json({ error: "Service momentanément indisponible. Réessayez." }, { status: 503 });
  }
}
