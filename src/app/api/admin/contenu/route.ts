import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { current, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BodyError, readJsonText } from "@/lib/request-body";
import { websiteContentSchema } from "@/lib/site-content-types";

const schema = z.object({ content: websiteContentSchema, revision: z.string().max(60).nullable() });

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  const user = await current();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Action réservée aux administrateurs." }, { status: user ? 403 : 401 });
  }
  try {
    const result = schema.safeParse(JSON.parse(await readJsonText(request, 160000)));
    if (!result.success) return NextResponse.json({ error: "Vérifiez les champs, les coordonnées et les numéros internationaux.", field: result.error.issues[0]?.path.join(".") }, { status: 400 });
    const { content, revision } = result.data;
    const json = JSON.stringify(content);
    const updated = await db().transaction(async transaction => {
      const rows = revision
        ? await transaction.execute(sql`update site_content set data = ${json}::text::jsonb, updated_at = clock_timestamp() where id = 1 and updated_at::text = ${revision} returning updated_at::text as revision`)
        : await transaction.execute(sql`insert into site_content(id, data) values(1, ${json}::text::jsonb) on conflict do nothing returning updated_at::text as revision`);
      if (!rows[0]) return null;
      await transaction.execute(sql`insert into audit(actor, action, entity) values(${user.id}, 'contenu du site publié', 'vitrine')`);
      return String(rows[0].revision);
    });
    return updated ? NextResponse.json({ revision: updated }) : NextResponse.json({ error: "Le contenu a changé depuis l’ouverture de cette page. Rechargez-la avant de publier à nouveau." }, { status: 409 });
  } catch (error) {
    if (error instanceof BodyError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Format invalide." }, { status: 400 });
    return NextResponse.json({ error: "Publication impossible. Réessayez." }, { status: 503 });
  }
}
