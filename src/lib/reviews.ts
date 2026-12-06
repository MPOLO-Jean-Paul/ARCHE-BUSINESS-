import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { missingSiteTable } from "./site-media";
import type { Review } from "./review-types";

const columns = sql`id,display_name,rating,comment,status,created_at`;
const review = (row: Record<string, unknown>): Review => ({
  id: String(row.id), displayName: String(row.display_name), rating: row.rating as Review["rating"],
  comment: String(row.comment), status: row.status as Review["status"], createdAt: new Date(String(row.created_at)).toISOString(),
});
export async function publishedReviews() {
  if (!process.env.DATABASE_URL) return [];
  try {
    const rows = await db().execute(sql`select ${columns} from reviews where status='published' order by published_at desc,id limit 12`);
    return rows.map(review);
  } catch (error) {
    if (missingSiteTable(error)) return [];
    throw error;
  }
}
export async function reviewOverview() {
  const [entries, distribution] = await Promise.all([
    db().execute(sql`select ${columns} from reviews order by (status='pending') desc,created_at desc,id limit 100`),
    db().execute(sql`select rating,count(*)::int as total,count(*) filter(where status='pending')::int as pending from reviews group by rating`),
  ]);
  return { entries: entries.map(review), distribution: distribution.map(row => ({ rating: Number(row.rating), total: Number(row.total), pending: Number(row.pending) })) };
}
