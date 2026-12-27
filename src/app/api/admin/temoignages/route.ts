import { sql } from "drizzle-orm";
import { z } from "zod";
import { actorRate } from "@/lib/actor-rate";
import { current, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BodyError, readJsonText } from "@/lib/request-body";

const presentation = z.object({ id: z.uuid(), action: z.enum(["publish", "hide", "delete"]) });
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...(status === 429 ? {"Retry-After":"3600"} : {}) } });

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  const user = await current();
  if (!user) return reply({ error: "Connexion requise." }, 401);
  if (user.role !== "admin" || !user.mfa) return reply({ error: "Accès réservé à l’administration." }, 403);
  try {
    if (!await actorRate("temoignages", user, 10, 60)) return reply({ error: "Trop d’actions. Réessayez plus tard." }, 429);
    const result = presentation.safeParse(JSON.parse(await readJsonText(request, 2000)));
    if (!result.success) return reply({ error: "Action invalide." }, 400);
    const { id, action } = result.data;
    const changed = await db().transaction(async transaction => {
      const rows = action === "delete" ? await transaction.execute(sql`delete from reviews where id=${id} returning id`)
        : await transaction.execute(sql`update reviews set status=${action === "publish" ? "published" : "hidden"},
          published_at=case when ${action === "publish"} then coalesce(published_at,now()) else null end where id=${id} returning id`);
      if (!rows.length) return false;
      await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},${`avis:${action}`},${id})`);
      return true;
    });
    return changed ? reply({ ok: true }) : reply({ error: "Avis introuvable." }, 404);
  } catch (error) {
    if (error instanceof BodyError) return reply({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return reply({ error: "Format invalide." }, 400);
    return reply({ error: "Modération momentanément indisponible." }, 503);
  }
}
