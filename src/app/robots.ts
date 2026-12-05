import { allowsIndexing } from "@/lib/release";
import { publicOrigin } from "@/lib/seo";
import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const indexing = allowsIndexing();
  const origin = publicOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: indexing ? "/" : undefined,
      disallow: indexing ? ["/admin", "/api/"] : ["/"],
    },
    sitemap: indexing && origin ? new URL("/sitemap.xml", origin).href : undefined,
  };
}
