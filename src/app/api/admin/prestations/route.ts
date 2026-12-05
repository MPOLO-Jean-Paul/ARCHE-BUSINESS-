import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { current, sameOrigin } from "@/lib/auth";
import { serviceCategories, serviceIcons } from "@/lib/catalog";
import { db } from "@/lib/db";
import { BodyError, readJsonText } from "@/lib/request-body";
import { serviceSlugPattern } from "@/lib/site-media-types";

const slug = z.string().min(1).max(50).regex(serviceSlugPattern);
const serviceFields = z.object({
  id: slug,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500),
  delay: z.string().trim().min(1).max(100),
  price: z.number().min(0).max(1000000).nullable(),
  unit: z.enum(["kg", "piece", "cbm"]).nullable(),
  minimum: z.number().positive().max(1000000).nullable(),
  category: z.enum(serviceCategories),
  icon: z.enum(serviceIcons).nullish(),
  featured: z.boolean(),
  position: z.number().int().min(0).max(10000),
}).refine(service => service.minimum === null || service.unit === "kg");

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  const user = await current();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Action réservée aux administrateurs." }, { status: user ? 403 : 401 });
  }
  try {
    const command = z.object({ action: z.enum(["create", "edit", "archive", "restore"]), data: z.unknown() })
      .safeParse(JSON.parse(await readJsonText(request, 5000)));
    if (!command.success) return NextResponse.json({ error: "Action invalide." }, { status: 400 });
    const { action, data } = command.data;
    const saved = await db().transaction(async transaction => {
      let id: string;
      if (action === "archive" || action === "restore") {
        id = slug.parse(data);
        const [row] = await transaction.execute(sql`update services set active = ${action === "restore"} where id = ${id} returning id`);
        if (!row) return false;
      } else {
        const { position, minimum, icon, ...fields } = serviceFields.parse(data);
        id = fields.id;
        const json = JSON.stringify({ ...fields, minimum: minimum ?? undefined, icon: icon ?? undefined });
        const rows = action === "create"
          ? await transaction.execute(sql`insert into services(id, data, position) values(${id}, ${json}::text::jsonb, ${position}) on conflict do nothing returning id`)
          : await transaction.execute(sql`update services set data = ${json}::text::jsonb, position = ${position} where id = ${id} returning id`);
        if (!rows[0]) return false;
      }
      const audit = { create: "prestation créée", edit: "prestation modifiée", archive: "prestation archivée", restore: "prestation restaurée" };
      await transaction.execute(sql`insert into audit(actor, action, entity) values(${user.id}, ${audit[action]}, ${id})`);
      return true;
    });
    if (saved) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: action === "create" ? "Cet identifiant existe déjà, y compris parmi les archives." : "Prestation introuvable." }, { status: action === "create" ? 409 : 404 });
  } catch (error) {
    if (error instanceof BodyError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof z.ZodError || error instanceof SyntaxError) return NextResponse.json({ error: "Vérifiez les champs, le tarif et l’unité du minimum." }, { status: 400 });
    return NextResponse.json({ error: "Modification impossible. Réessayez." }, { status: 503 });
  }
}
