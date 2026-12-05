import "server-only";
import { sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "./db";
import { defaultContent, websiteContentSchema, type WebsiteContent } from "./site-content-types";
import { missingSiteTable } from "./site-media";

export const websiteContent = cache(async (): Promise<{ content: WebsiteContent; revision: string | null }> => {
  if (!process.env.DATABASE_URL) return { content: defaultContent, revision: null };
  try {
    const [row] = await db().execute(sql`select data, updated_at::text as revision from site_content where id = 1`);
    if (row) return { content: websiteContentSchema.parse({ ...defaultContent, ...row.data as object }), revision: String(row.revision) };
  } catch (error) {
    if (!missingSiteTable(error)) throw error;
  }
  return { content: defaultContent, revision: null };
});
