import { otpCode } from "../src/lib/otp";
import { test, expect, fixtureId, jsonHeaders, password, agentSecret, adminSecret, step } from "./fixtures";

test("Un agent enrôlé ne consulte et ne traite que ses devis attribués", async ({ browser, db, admin, agent, signIn }) => {
  const adminContext = await browser.newContext();
  const agentContext = await browser.newContext();
  const assigned = fixtureId("devis-attribue"), other = fixtureId("devis-non-attribue");
  const name = "Recette attribuée", unseen = "Recette hors périmètre";
  try {
    for (const [id, label] of [[assigned, name], [other, unseen]]) {
      await db`insert into quotes(id,request_key,reference,service_id,data) values(${id},${id},${"AB-FICTIF-"+id.slice(0,8)},'cargo',${JSON.stringify({name:label,service:"cargo",phone:"+243999001020"})}::text::jsonb)`;
    }
    const base = step();
    const owner = await signIn(admin, adminContext, base - 1);
    const staff = await signIn(agent, agentContext);
    const page = await agentContext.newPage();
    await page.goto("/admin/demandes");
    await expect(page).toHaveURL(/\/admin\/compte$/);
    await expect(page.getByRole("heading", { name: "Activer l’authentification à deux facteurs" })).toBeVisible();
    expect((await staff.patch("/api/admin", { headers: jsonHeaders, data: { kind: "quote", id: assigned, status: "en cours" } })).status()).toBe(403);
    const issue = await owner.post("/api/admin/mfa", { headers: jsonHeaders, data: { action: "issue", id: agent.id, otp: otpCode(adminSecret, base) } });
    expect(issue.status(), await issue.text()).toBe(200);
    const { code } = await issue.json();
    const limited = await signIn(agent, agentContext);
    const agentStep = step();
    const enrolled = await limited.post("/api/admin/mfa", { headers: jsonHeaders, data: { action: "enroll", code, password, secret: agentSecret, otp: otpCode(agentSecret, agentStep - 1) } });
    expect(enrolled.status(), await enrolled.text()).toBe(200);
    const loginWithoutOtp = await limited.post("/api/admin/login", { headers: jsonHeaders, data: { email: agent.email, password } });
    expect(loginWithoutOtp.status()).toBe(401);
    const authorized = await signIn({ ...agent, secret: agentSecret }, agentContext, agentStep);
    expect((await authorized.get("/api/admin/export")).status()).toBe(403);
    expect((await owner.patch("/api/admin", { headers: jsonHeaders, data: { kind: "assign", id: assigned, agent: agent.id } })).status()).toBe(200);
    await page.goto("/admin/demandes");
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    await expect(page.getByText(unseen, { exact: true })).toHaveCount(0);
    expect((await authorized.patch("/api/admin", { headers: jsonHeaders, data: { kind: "quote", id: other, status: "en cours" } })).ok()).toBe(false);
    expect((await authorized.patch("/api/admin", { headers: jsonHeaders, data: { kind: "quote", id: assigned, status: "en cours" } })).status()).toBe(200);
  } finally {
    await db`delete from quotes where id in (${assigned},${other})`;
    await Promise.all([adminContext.close(),agentContext.close()]);
  }
});

test("Export limité avec nouveau TOTP, acteur et volume au journal", async ({ context, db, admin, signIn }) => {
  const id = fixtureId("devis-export");
  const reference = "AB-FICTIF-EXPORT";
  try {
    await db`insert into quotes(id,request_key,reference,service_id,data) values(${id},${id},${reference},'cargo','{"name":"Export fictif","service":"cargo"}'::jsonb)`;
    const base = step();
    const api = await signIn(admin, context, base - 1);
    expect((await api.get("/api/admin/export")).status()).toBe(405);
    const exported = await api.post("/api/admin/export", { headers: jsonHeaders, data: { otp: otpCode(adminSecret, base), filters: { q: reference } } });
    expect(exported.status(), await exported.text()).toBe(200);
    expect(await exported.text()).toContain(reference);
    expect(await db`select action,entity,volume from audit where actor=${admin.id} and action='export CSV des devis'`).toEqual([{ action: "export CSV des devis", entity: "devis", volume: 1 }]);
  } finally {
    await db`delete from quotes where id=${id}`;
  }
});
