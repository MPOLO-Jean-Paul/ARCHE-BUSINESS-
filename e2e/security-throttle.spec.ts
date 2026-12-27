import { test, expect, jsonHeaders } from "./fixtures";

test("API : la limite PostgreSQL atomique protège même les corps invalides et indique Retry-After", async ({ request, db }) => {
  const key = "edge:submit-quote:global";
  const [before] = await db`select window_start,hits from limits where key=${key}`;
  try {
    await db`insert into limits(key,window_start,hits) values(${key},now(),178)
      on conflict(key) do update set window_start=excluded.window_start,hits=excluded.hits`;
    const responses = await Promise.all(Array.from({length:6},()=>request.post("/api/devis",{headers:jsonHeaders,data:{}})));
    expect(responses.map(r=>r.status()).sort()).toEqual([400,400,429,429,429,429]);
    for (const response of responses.filter(r=>r.status()===429)) {
      expect(response.headers()["retry-after"]).toBe("60");
      expect(response.headers()["cache-control"]).toContain("no-store");
    }
    const [row] = await db`select hits from limits where key=${key}`;
    expect(row.hits).toBe(184);
    await db`update limits set window_start = now() - interval '61 seconds' where key=${key}`;
    expect((await request.post("/api/devis",{headers:jsonHeaders,data:{}})).status()).toBe(400);
    const [reset] = await db`select hits from limits where key=${key}`;
    expect(reset.hits).toBe(1);
  } finally {
    if (before) await db`update limits set hits=${before.hits},window_start=${before.window_start} where key=${key}`;
    else await db`delete from limits where key=${key}`;
  }
});
