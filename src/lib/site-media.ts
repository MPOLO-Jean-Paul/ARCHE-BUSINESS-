import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "./db";
import type { MediaAsset, MediaPlacement, SiteImage, SiteImageMap } from "./site-media-types";

const bundledServices = {
  express: "fret-aerien", standard: "fret-aerien", maritime: "fret-maritime", cargo: "cargo",
  electronique: "electronique", batteries: "electronique", telephone: "electronique", ordinateur: "electronique",
} as const;

function bundledPhoto(name: string, alt = ""): SiteImage | undefined {
  for (const directory of ["media/photos-approuvees", "media"]) {
    const path = `${directory}/${name}.webp`;
    if (existsSync(join(process.cwd(), "public", path))) {
      return { src: `/${path}`, alt, illustration: directory === "media" };
    }
  }
}

function bundledImage(slot: string): SiteImage | undefined {
  if (slot === "accueil" || slot === "connexion") {
    const photo = bundledPhoto("hero-retrait");
    if (photo && slot === "accueil") {
      photo.alt = photo.illustration ? "Illustration générée par IA : retrait de colis" : "Point de retrait Arche Business à Lubumbashi";
    }
    return photo;
  }
  if (slot === "logo-clair" || slot === "icone") return { src: "/brand/arche-mark-v2.svg", alt: "" };
  if (slot === "logo-sombre") return { src: "/brand/arche-mark-v2-dark.svg", alt: "" };
  if (/^avatar-[123]$/.test(slot)) return { src: `/illustrations/${slot}.svg`, alt: "" };
  const serviceId = slot.slice(8) as keyof typeof bundledServices;
  if (slot.startsWith("service-") && Object.hasOwn(bundledServices, serviceId)) return bundledPhoto(bundledServices[serviceId]);
}

export function mediaAt(images: SiteImageMap, slot: string): SiteImage | null {
  return images[slot] === undefined ? bundledImage(slot) ?? null : images[slot];
}

// Defaults keep existing deployments readable while an additive migration is pending.
export function missingSiteTable(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === "42P01") return true;
  return "cause" in error && error.cause !== error && missingSiteTable(error.cause);
}

export const siteImages = cache(async (): Promise<SiteImageMap> => {
  if (!process.env.DATABASE_URL) return {};
  try {
    const rows = await db().execute(sql`
      select p.slot, p.mode, m.id, m.alt
      from site_media_placements p left join site_media m on p.media_id = m.id`);
    return Object.fromEntries(rows.map(row => {
      const slot = String(row.slot);
      return [slot, row.mode === "hidden" ? null : {
        src: `/api/media/${encodeURIComponent(slot)}?v=${String(row.id)}`,
        alt: String(row.alt ?? ""),
        uploaded: true,
      }];
    }));
  } catch (error) {
    if (missingSiteTable(error)) return {};
    throw error;
  }
});

export async function mediaLibrary(): Promise<{ assets: MediaAsset[]; placements: MediaPlacement[] }> {
  const [media, slots] = await Promise.all([
    db().execute(sql`select id, name, alt from site_media order by created_at desc, id`),
    db().execute(sql`select slot, mode, media_id from site_media_placements order by slot`),
  ]);
  return {
    assets: media.map(row => ({ id: String(row.id), name: String(row.name), alt: String(row.alt) })),
    placements: slots.map(row => ({ slot: String(row.slot), mode: row.mode === "custom" ? "custom" : "hidden", mediaId: row.media_id ? String(row.media_id) : null })),
  };
}
