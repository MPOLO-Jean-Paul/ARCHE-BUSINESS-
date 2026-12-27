import { sql } from "drizzle-orm";
import { z } from "zod";
import { actorRate } from "@/lib/actor-rate";
import { consumeFreshOtp, current, sameOrigin } from "@/lib/auth";
import { quoteRows } from "@/lib/admin-query";
import { csvRow } from "@/lib/csv";
import { db } from "@/lib/db";
import { BodyError, readJsonText } from "@/lib/request-body";

const protection = { "Cache-Control": "private, no-store" };
const reply = (error: string, status: number) => Response.json({ error }, { status, headers: {...protection, ...(status === 429 ? {"Retry-After":"3600"} : {})} });
const filters = z.object({ status: z.string().optional(), service: z.string().optional(), from: z.string().optional(), to: z.string().optional(), q: z.string().optional(), channel: z.string().optional(), kind: z.string().optional() });
const schema = z.object({ otp: z.string().regex(/^\d{6}$/), filters });

export async function GET() {
  const user = await current();
  if (!user) return reply("Connexion requise.", 401);
  if (user.role !== "admin") return reply("Accès réservé.", 403);
  return reply("Validez l’export avec un nouveau code MFA.", 405);
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply("Origine refusée.", 403);
  const user = await current();
  if (!user) return reply("Connexion requise.", 401);
  if (user.role !== "admin" || !user.mfa) return reply("Accès réservé.", 403);
  try {
    if (!await actorRate("export", user, 4, 16)) return reply("Trop de demandes. Réessayez plus tard.", 429);
    const result = schema.safeParse(JSON.parse(await readJsonText(request, 4096)));
    if (!result.success) return reply("Saisissez un code MFA valide.", 400);
    const rows = await db().transaction(async transaction => {
      if (!await consumeFreshOtp(transaction, user, result.data.otp)) return null;
      const records = await quoteRows(user, result.data.filters, 5000, 0, transaction);
      await transaction.execute(sql`insert into audit(actor,action,entity,volume) values(${user.id},'export CSV des devis','devis',${records.length})`);
      return records;
    });
    if (!rows) return reply("Code invalide ou déjà utilisé. Attendez le code suivant.", 403);
    const data = [csvRow(["Référence","Statut","Nom","Téléphone","Service","Origine","Destination","Date"]), ...rows.map(row => {
      const quote = row.data as Record<string, unknown>;
      return csvRow([row.reference,row.status,quote.name,quote.phone,quote.service,quote.origin,quote.destination,row.created_at]);
    })].join("\r\n");
    return new Response(`\uFEFF${data}`, { headers: { ...protection, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=arche-devis.csv" } });
  } catch (error) {
    if (error instanceof BodyError) return reply(error.message, error.status);
    if (error instanceof SyntaxError) return reply("Format invalide.", 400);
    return reply("Export indisponible.", 503);
  }
}
