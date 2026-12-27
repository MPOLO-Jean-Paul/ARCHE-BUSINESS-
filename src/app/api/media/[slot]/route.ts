import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { missingSiteTable } from "@/lib/site-media";
import { authorizeSurface, strictIsolation } from "@/lib/surface-boundary";
import { isMediaSlot } from "@/lib/site-media-types";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (slot === "connexion" && strictIsolation()) {
    const boundary = await authorizeSurface("/api/media/connexion",request.method,request.headers);
    if (!boundary.allowed || !boundary.admin) return new Response(null,{status:404,headers});
  }
  if (!process.env.DATABASE_URL || !isMediaSlot(slot)) return new Response(null, { status: 404, headers });
  const version = new URL(request.url).searchParams.get("v");
  try {
    const [row] = await db().execute(sql`
      select m.image, m.id
      from site_media_placements p join site_media m on m.id = p.media_id
      where p.slot = ${slot} and p.mode = 'custom'
      and (${!slot.startsWith("service-")} or exists (
        select 1 from services where id = ${slot.slice(8)} and active
      ))`);
    if (!row || (version && version !== String(row.id))) return new Response(null, { status: 404, headers });
    return new Response(new Uint8Array(row.image as Buffer), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch (error) {
    return new Response(null, { status: missingSiteTable(error) ? 404 : 503, headers });
  }
}
