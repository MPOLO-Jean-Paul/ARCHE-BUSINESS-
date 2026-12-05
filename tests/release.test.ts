import { describe, expect, it, vi } from "vitest";
import { allowsIndexing, collectsPublicRequests, isolatedRecette } from "../src/lib/release";

describe("Conditions d’ouverture", () => {
  it("circonscrit la collecte fictive au PostgreSQL local dédié", () => {
    const environment = {
      ARCHE_RECETTE: "1", PUBLIC_LAUNCH: "0", PUBLIC_INDEXING: "0",
      SITE_URL: "http://localhost:3000",
      DATABASE_URL: "postgres://arche:fictif@127.0.0.1:55433/arche_recette",
    };
    expect(isolatedRecette(environment)).toBe(true);
    expect(isolatedRecette({ ...environment, DATABASE_URL: environment.DATABASE_URL.replace("127.0.0.1", "example.test") })).toBe(false);
    expect(isolatedRecette({ ...environment, DATABASE_URL: environment.DATABASE_URL.replace("arche_recette", "autre_base") })).toBe(false);
    expect(isolatedRecette({ ...environment, SITE_URL: "https://example.test" })).toBe(false);
  });

  it("maintient la collecte fermée par défaut, indépendamment de l’indexation", () => {
    try {
      vi.stubEnv("ARCHE_RECETTE", "0");
      vi.stubEnv("PUBLIC_LAUNCH", "0");
      vi.stubEnv("PUBLIC_INDEXING", "1");
      vi.stubEnv("SITE_URL", "https://example.test");
      expect(allowsIndexing()).toBe(true);
      expect(collectsPublicRequests()).toBe(false);
      vi.stubEnv("SITE_URL", "http://localhost:3000");
      expect(allowsIndexing()).toBe(false);
    } finally { vi.unstubAllEnvs(); }
  });
});
