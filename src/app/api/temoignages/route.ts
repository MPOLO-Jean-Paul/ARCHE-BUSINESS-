import { sql } from "drizzle-orm";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth";
import { db, rate } from "@/lib/db";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { privateRateKey } from "@/lib/privacy-server";
import { collectsPublicRequests } from "@/lib/release";
import { BodyError, readJsonText } from "@/lib/request-body";

const schema = z.object({ requestKey: z.uuid(), displayName: z.string().trim().min(2).max(80), rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(1200), consent: z.literal("yes"), websiteCheck: z.literal("").optional() });
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...(status === 429 ? {"Retry-After":"3600"} : {}) } });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  if (!collectsPublicRequests()) return reply({ error: "Le dépôt d’avis est indisponible en aperçu." }, 503);
  try {
    const result = schema.safeParse(JSON.parse(await readJsonText(request, 6000)));
    if (!result.success) return reply({ error: "Vérifiez le nom affiché, la note, le texte et l’autorisation de publication." }, 400);
    const { requestKey, displayName, rating, comment } = result.data;
    async function replay() {
      const [row] = await db().execute(sql`select (display_name=${displayName} and rating=${rating} and comment=${comment}) as identical from reviews where request_key=${requestKey}`);
      return row ? row.identical === true ? reply({ ok: true }) : reply({ error: "Référence d’avis en conflit." }, 409) : null;
    }
    const previous = await replay();
    if (previous) return previous;
    const key = privateRateKey("avis", displayName.normalize("NFKC").toLowerCase());
    if (!await rate("avis:global", 50, 3600) || !await rate(key, 4, 3600)) return reply({ error: "Trop de demandes. Réessayez plus tard." }, 429);
    const [row] = await db().execute(sql`insert into reviews(request_key,display_name,rating,comment,notice_version)
      values(${requestKey},${displayName},${rating},${comment},${PRIVACY_VERSION}) on conflict(request_key) do nothing returning id`);
    return row ? reply({ ok: true }, 201) : await replay() ?? reply({ error: "Enregistrement indisponible." }, 503);
  } catch (error) {
    if (error instanceof BodyError) return reply({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return reply({ error: "Format invalide." }, 400);
    return reply({ error: "Enregistrement momentanément indisponible." }, 503);
  }
}
