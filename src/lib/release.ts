// La recette ouvre exclusivement la collecte sur le serveur local et la base fictive dédiés.
export function isolatedRecette(env: Readonly<Record<string, string | undefined>> = process.env) {
  if (env.ARCHE_RECETTE !== "1" || env.PUBLIC_LAUNCH === "1" || env.PUBLIC_INDEXING === "1") return false;
  try {
    const db = new URL(env.DATABASE_URL ?? "");
    return ["postgres:", "postgresql:"].includes(db.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(db.hostname)
      && db.pathname === "/arche_recette" && db.username === "arche" && env.SITE_URL === "http://localhost:3000";
  } catch {
    return false;
  }
}

export function collectsPublicRequests() {
  return Boolean(process.env.DATABASE_URL && (process.env.PUBLIC_LAUNCH === "1" || isolatedRecette()));
}

export function allowsIndexing() {
  if (process.env.PUBLIC_INDEXING !== "1" || process.env.ARCHE_RECETTE === "1") return false;
  try {
    return new URL(process.env.SITE_URL ?? "").protocol === "https:";
  } catch {
    return false;
  }
}
