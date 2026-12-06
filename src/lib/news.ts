import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { missingSiteTable } from "./site-media";
import { prepareImage } from "./image-upload";
import { BodyError } from "./request-body";
import { newsMediaMaxBytes, newsPhotoMaxBytes, type NewsMediaType, type NewsPost } from "./news-types";

const fields = sql`id,title,description,media_type,media_alt,published_at,updated_at`;
const date = (value: unknown) => new Date(String(value)).toISOString();
function post(row: Record<string, unknown>): NewsPost {
  return {
    id: String(row.id), title: String(row.title), description: String(row.description),
    mediaType: row.media_type as NewsMediaType | null, mediaAlt: String(row.media_alt),
    publishedAt: row.published_at ? date(row.published_at) : null, updatedAt: date(row.updated_at),
  };
}

export async function publishedNews(id?: string) {
  if (!process.env.DATABASE_URL || (id !== undefined && !z.uuid().safeParse(id).success)) return [];
  try {
    const restriction = id ? sql`and id=${id}` : sql``;
    return (await db().execute(sql`select ${fields} from news_posts where published_at is not null ${restriction}
      order by published_at desc,id limit ${id ? 1 : 60}`)).map(post);
  } catch (error) {
    if (missingSiteTable(error)) return [];
    throw error;
  }
}

export async function adminNews() {
  return (await db().execute(sql`select ${fields} from news_posts order by created_at desc,id limit 200`)).map(post);
}

export async function prepareNewsMedia(file: File): Promise<{ bytes: Buffer; type: NewsMediaType }> {
  if (file.type.startsWith("image/")) {
    return { bytes: await prepareImage(file, { maxBytes: newsPhotoMaxBytes, maxSide: 1600 }), type: "image/webp" };
  }
  if (!file.size || file.size > newsMediaMaxBytes) throw new BodyError(413, "Vidéo de 8 Mo maximum.");
  if (file.type !== "video/mp4" && file.type !== "video/webm") throw new BodyError(415, "Choisissez une photo, un MP4 ou un WebM.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mp4 = bytes.length >= 24 && bytes.toString("ascii", 4, 8) === "ftyp" && bytes.readUInt32BE(0) >= 16 && bytes.readUInt32BE(0) <= bytes.length;
  const webm = bytes.length >= 16 && bytes.readUInt32BE(0) === 0x1a45dfa3 && bytes.subarray(4, 96).includes(Buffer.from([0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d]));
  if (file.type === "video/mp4" ? !mp4 : !webm) throw new BodyError(400, "Le contenu du fichier vidéo ne correspond pas à son format.");
  return { bytes, type: file.type };
}

export async function newsMedia(request: Request, id: string, admin = false) {
  if (!process.env.DATABASE_URL || !z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const visible = admin ? sql`` : sql`and published_at is not null`;
  const [row] = await db().execute(sql`select media_type,octet_length(media) as size,
    ${request.method === "HEAD" ? sql`null` : sql`media`} as bytes from news_posts where id=${id} and media is not null ${visible}`);
  if (!row) return new Response(null, { status: 404 });
  const size = Number(row.size);
  const headers = new Headers({
    "Content-Type": String(row.media_type), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox", "Accept-Ranges": "bytes",
  });
  const requested = request.headers.get("range");
  let start = 0;
  let end = size - 1;
  if (requested) {
    const range = /^bytes=(\d{0,10})-(\d{0,10})$/.exec(requested);
    if (range?.[1]) {
      start = Number(range[1]);
      end = range[2] ? Math.min(Number(range[2]), end) : end;
    } else if (range?.[2] && Number(range[2]) > 0) {
      start = Math.max(0, size - Number(range[2]));
    } else {
      start = size;
    }
    if (start >= size || end < start) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  const body = request.method === "HEAD" ? null : new Uint8Array((row.bytes as Uint8Array).subarray(start, end + 1));
  return new Response(body, { status: requested ? 206 : 200, headers });
}
