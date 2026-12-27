import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { current, sameOrigin } from "@/lib/auth";
import { db, rate } from "@/lib/db";
import { prepareImage } from "@/lib/image-upload";
import { BodyError, readJsonText, readMultipart } from "@/lib/request-body";
import { isMediaSlot } from "@/lib/site-media-types";

const details = z.object({ name: z.string().trim().min(1).max(120), alt: z.string().trim().max(180) });
const changes = z.discriminatedUnion("action", [
  details.extend({ action: z.literal("edit"), id: z.uuid() }),
  z.object({ action: z.literal("delete"), id: z.uuid() }),
  z.object({ action: z.literal("placement"), slot: z.string().refine(isMediaSlot), value: z.union([z.uuid(), z.literal("default"), z.literal("hidden")]) }),
]);

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, ...(status === 429 ? {headers:{"Retry-After":"300"}} : {}) });
}

async function editor(request: Request) {
  if (!sameOrigin(request)) return fail("Origine refusée.", 403);
  const user = await current();
  if (!user) return fail("Connexion requise.", 401);
  return user.role === "admin" ? user : fail("Action réservée aux administrateurs.", 403);
}

export async function POST(request: Request) {
  const user = await editor(request);
  if (user instanceof Response) return user;
  try {
    if (!await rate(`media-upload:${user.id}`, 25, 300)) return fail("Trop de téléversements. Réessayez dans quelques minutes.", 429);
    const form = await readMultipart(request, 5300000);
    const files = [...form.values()].filter(value => value instanceof File);
    const file = form.get("image");
    const data = details.safeParse({ name: form.get("name"), alt: form.get("alt") ?? "" });
    if (!(file instanceof File) || files.length !== 1 || !data.success) return fail("Renseignez le nom et choisissez un seul fichier.", 400);
    const image = await prepareImage(file, { maxBytes: 5000000, maxSide: 1600 });
    const id = await db().transaction(async transaction => {
      await transaction.execute(sql`select pg_advisory_xact_lock(42805176)`);
      const [count] = await transaction.execute(sql`select count(*) as total from site_media`);
      if (Number(count.total) >= 250) return null;
      const [row] = await transaction.execute(sql`
        insert into site_media(name, alt, image) values(${data.data.name}, ${data.data.alt}, ${image}) returning id`);
      await transaction.execute(sql`insert into audit(actor, action, entity) values(${user.id}, 'média ajouté', ${String(row.id)})`);
      return String(row.id);
    });
    return id ? NextResponse.json({ id }, { status: 201 }) : fail("La médiathèque contient déjà 250 images.", 409);
  } catch (error) {
    if (error instanceof BodyError) return fail(error.message, error.status);
    return fail("Impossible d’ajouter l’image. Réessayez.", 503);
  }
}

export async function PATCH(request: Request) {
  const user = await editor(request);
  if (user instanceof Response) return user;
  try {
    const command = changes.safeParse(JSON.parse(await readJsonText(request, 3000)));
    if (!command.success) return fail("Modification invalide.", 400);
    const data = command.data;
    const saved = await db().transaction(async transaction => {
      if (data.action === "placement") {
        if (data.slot.startsWith("service-")) {
          const [service] = await transaction.execute(sql`select id from services where id = ${data.slot.slice(8)}`);
          if (!service) return false;
        }
        if (data.value === "default") {
          await transaction.execute(sql`delete from site_media_placements where slot = ${data.slot}`);
        } else {
          const asset = data.value === "hidden" ? null : data.value;
          if (asset) {
            const [row] = await transaction.execute(sql`select id from site_media where id = ${asset} for key share`);
            if (!row) return false;
          }
          const mode = asset ? "custom" : "hidden";
          await transaction.execute(sql`
            insert into site_media_placements(slot, mode, media_id) values(${data.slot}, ${mode}, ${asset})
            on conflict(slot) do update set mode = excluded.mode, media_id = excluded.media_id`);
        }
        await transaction.execute(sql`insert into audit(actor, action, entity) values(${user.id}, 'emplacement média modifié', ${data.slot})`);
      } else {
        const [row] = await transaction.execute(sql`select id from site_media where id = ${data.id} for update`);
        if (!row) return false;
        if (data.action === "edit") {
          await transaction.execute(sql`update site_media set name = ${data.name}, alt = ${data.alt} where id = ${data.id}`);
        } else {
          await transaction.execute(sql`update site_media_placements set mode = 'hidden', media_id = null where media_id = ${data.id}`);
          await transaction.execute(sql`delete from site_media where id = ${data.id}`);
        }
        const action = data.action === "edit" ? "média modifié" : "média supprimé";
        await transaction.execute(sql`insert into audit(actor, action, entity) values(${user.id}, ${action}, ${data.id})`);
      }
      return true;
    });
    return saved ? NextResponse.json({ ok: true }) : fail("L’image ou l’emplacement n’existe plus.", 404);
  } catch (error) {
    if (error instanceof BodyError) return fail(error.message, error.status);
    if (error instanceof SyntaxError) return fail("Format invalide.", 400);
    return fail("Impossible d’enregistrer cette modification. Réessayez.", 503);
  }
}
