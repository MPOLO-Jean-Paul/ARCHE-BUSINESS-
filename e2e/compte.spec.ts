import { otpCode } from "../src/lib/otp";
import { test, expect, agentSecret, adminSecret, jsonHeaders, password, step } from "./fixtures";

// Les codes de test utilisent le même intervalle que le serveur. Éviter de
// démarrer deux connexions successives juste à la bascule d’une fenêtre.
async function stableStep(){
  const remaining = 30_000 - Date.now() % 30_000;
  if(remaining < 6_000) await new Promise(resolve=>setTimeout(resolve,remaining+100));
  return step();
}

test("Changement de mot de passe et fermeture des sessions", async ({ browser, context, admin, signIn }) => {
  const second = await browser.newContext();
  try {
    const now = await stableStep();
    const primary = await signIn(admin, context, now - 1);
    const parallel = await signIn(admin, second, now);
    const nextPassword = "nouveau-mot-de-passe-fictif-2026";
    const update = await primary.post("/api/admin/password", { headers: jsonHeaders, data: { oldPassword: password, newPassword: nextPassword } });
    expect(update.status(), await update.text()).toBe(200);
    expect((await parallel.get("/api/admin/export")).status()).toBe(401);
    const signin = await primary.post("/api/admin/login", { headers: jsonHeaders, data: { email: admin.email, password: nextPassword, otp: otpCode(adminSecret, Math.max(now + 1, step())) } });
    expect(signin.status(), await signin.text()).toBe(200);
    expect((await primary.delete("/api/admin", { headers: jsonHeaders })).status()).toBe(200);
    expect((await primary.get("/api/admin/export")).status()).toBe(401);
  } finally { await second.close(); }
});

test("Récupération MFA d’un agent et révocation des sessions", async ({ browser, context, db, admin, agent, signIn }) => {
  const agentContext = await browser.newContext();
  try {
    const { sealOtp } = await import("../src/lib/otp");
    await db`update users set otp_cipher=${sealOtp(agentSecret)} where id=${agent.id}`;
    const adminStep = step();
    const administrator = await signIn(admin, context, adminStep);
    const staff = await signIn({ ...agent, secret: agentSecret }, agentContext);
    const resetStep = Math.max(adminStep + 1, step());
    const reset = await administrator.post("/api/admin/mfa", { headers: jsonHeaders, data: { action: "issue", id: agent.id, otp: otpCode(adminSecret, resetStep) } });
    expect(reset.status(), await reset.text()).toBe(200);
    expect((await staff.get("/api/admin/export")).status()).toBe(401);
    expect(await db`select otp_cipher from users where id=${agent.id}`).toEqual([{ otp_cipher: null }]);
    expect(await db`select code_hash from agent_mfa_enrollments where user_id=${agent.id}`).toHaveLength(1);
    await signIn(agent, agentContext);
    const page = await agentContext.newPage();
    await page.goto("/admin/demandes");
    await expect(page).toHaveURL(/\/admin\/compte$/);
  } finally { await agentContext.close(); }
});
