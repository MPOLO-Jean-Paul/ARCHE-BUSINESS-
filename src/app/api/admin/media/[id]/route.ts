import { sql } from "drizzle-orm";
import { z } from "zod";
import { current } from "@/lib/auth";
import { db } from "@/lib/db";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await current();
  if (user?.role !== "admin" || !z.uuid().safeParse(id).success) return new Response(null, { status: 404, headers });
  const [row] = await db().execute(sql`select image from site_media where id = ${id}`);
  if (!row) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(row.image as Buffer), { headers: { ...headers, "Content-Type": "image/webp" } });
}
