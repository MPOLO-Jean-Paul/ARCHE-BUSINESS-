import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { actorRate } from "@/lib/actor-rate";
import { current, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailAvailable, processMailSafely } from "@/lib/mail";
import { queuePublication } from "@/lib/news-mail";
import { prepareNewsMedia } from "@/lib/news";
import { newsMediaMaxBytes } from "@/lib/news-types";
import { BodyError, readJsonText, readMultipart } from "@/lib/request-body";

class NewsError extends Error { constructor(message: string, readonly status = 400) { super(message); } }
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...(status === 429 ? {"Retry-After":"3600"} : {}) } });
const title = z.string().trim().min(3).max(140).refine(text => !/[\r\n]/.test(text));
const editor = z.object({ id: z.union([z.literal(""), z.uuid()]), title, description: z.string().trim().min(10).max(6000), mediaAlt: z.string().trim().max(180) });
const action = z.object({ id: z.uuid(), action: z.enum(["publish", "unpublish", "delete"]), notify: z.boolean().optional(), authorized: z.boolean().optional() });

async function authorize(request: Request) {
  if (!sameOrigin(request)) throw new NewsError("Origine refusée.", 403);
  const user = await current();
  if (!user) throw new NewsError("Connexion requise.", 401);
  if (user.role !== "admin" || !user.mfa) throw new NewsError("Accès réservé à l’administration.", 403);
  if (!await actorRate("actualites", user, 10, 45)) throw new NewsError("Trop de modifications. Réessayez plus tard.", 429);
  return user;
}

function handle(error: unknown) {
  if (error instanceof BodyError || error instanceof NewsError) return reply({ error: error.message }, error.status);
  if (error instanceof SyntaxError || error instanceof z.ZodError) return reply({ error: "Vérifiez les champs de la publication." }, 400);
  return reply({ error: "Modification momentanément indisponible." }, 503);
}

export async function POST(request: Request) {
  try {
    const user = await authorize(request);
    const form = await readMultipart(request, newsMediaMaxBytes + 120000);
    const input = editor.parse({ id: form.get("id") ?? "", title: form.get("title"), description: form.get("description"), mediaAlt: form.get("mediaAlt") ?? "" });
    if (form.getAll("media").length > 1 || [...form.entries()].some(([name, value]) => name !== "media" && value instanceof File)) {
      throw new NewsError("Sélectionnez un seul fichier.");
    }
    const file = form.get("media");
    const media = file instanceof File && file.size ? await prepareNewsMedia(file) : null;
    const remove = form.get("removeMedia") === "on";
    const id = await db().transaction(async transaction => {
      let row;
      if (input.id) {
        const [previous] = await transaction.execute(sql`select published_at,media_type from news_posts where id=${input.id} for update`);
        if (!previous) throw new NewsError("Actualité introuvable.", 404);
        const mediaType = media?.type ?? (remove ? null : previous.media_type);
        if (previous.published_at && mediaType && !input.mediaAlt) throw new NewsError("Décrivez le visuel de la publication.");
        if (previous.published_at && media && form.get("authorizedMedia") !== "on") throw new NewsError("Confirmez le droit de partager le nouveau visuel.");
        [row] = await transaction.execute(sql`update news_posts set title=${input.title},description=${input.description},media_alt=${input.mediaAlt},
          media=case when ${media !== null} then ${media?.bytes ?? null}::bytea when ${remove} then null else media end,
          media_type=${mediaType},updated_at=now() where id=${input.id} returning id`);
      } else {
        [row] = await transaction.execute(sql`insert into news_posts(title,description,media,media_type,media_alt)
          values(${input.title},${input.description},${media?.bytes ?? null},${media?.type ?? null},${input.mediaAlt}) returning id`);
      }
      const id = String(row.id);
      await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'actualité:enregistrer',${id})`);
      return id;
    });
    return reply({ id }, input.id ? 200 : 201);
  } catch (error) { return handle(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await authorize(request);
    const input = action.parse(JSON.parse(await readJsonText(request, 3000)));
    if (input.notify && (input.action !== "publish" || !mailAvailable())) throw new NewsError("L’envoi aux abonnés est indisponible.", 503);
    const queued = await db().transaction(async transaction => {
      const [post] = await transaction.execute(sql`select title,description,media_type,media_alt,published_at from news_posts where id=${input.id} for update`);
      if (!post) throw new NewsError("Actualité introuvable.", 404);
      let count = 0;
      if (input.action === "publish") {
        if (input.authorized !== true) throw new NewsError("Confirmez l’autorisation de publier ce contenu.");
        if (post.media_type && !String(post.media_alt).trim()) throw new NewsError("Décrivez le visuel avant de publier.");
        await transaction.execute(sql`update news_posts set published_at=coalesce(published_at,now()) where id=${input.id}`);
        if (input.notify) count = await queuePublication(transaction, { id: input.id, title: String(post.title), description: String(post.description) });
      } else if (input.action === "unpublish") {
        await transaction.execute(sql`update news_posts set published_at=null where id=${input.id}`);
        await transaction.execute(sql`update mail_outbox set status='cancelled' where news_id=${input.id} and status in ('pending','failed')`);
      } else {
        await transaction.execute(sql`delete from news_posts where id=${input.id}`);
      }
      await transaction.execute(sql`insert into audit(actor,action,entity,volume) values(${user.id},${`actualité:${input.action}`},${input.id},${count})`);
      return count;
    });
    if (queued) after(() => processMailSafely({ newsId: input.id }));
    return reply({ ok: true, queued });
  } catch (error) { return handle(error); }
}
