import { test as base, expect, type APIRequestContext, type BrowserContext } from "@playwright/test";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { otpCode, sealOtp } from "../src/lib/otp";
import { isolatedRecette } from "../src/lib/release";

export { expect };
export const origin = "http://localhost:3000";
export const jsonHeaders = { origin, "content-type": "application/json" };
export const step = () => Math.floor(Date.now() / 30000);
export const adminSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
export const agentSecret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
export const password = "recette-exclusive-arche-2026";

export function fixtureId(name: string) {
  const value = createHash("sha256").update(`arche-recette:${name}`).digest("hex");
  return `${value.slice(0,8)}-${value.slice(8,12)}-4${value.slice(13,16)}-8${value.slice(17,20)}-${value.slice(20,32)}`;
}

export type FixtureAccount = { id: string; email: string; secret?: string };
export const test = base.extend<{
  db: ReturnType<typeof postgres>;
  admin: FixtureAccount;
  agent: FixtureAccount;
  signIn: (account: FixtureAccount, context: BrowserContext, codeStep?: number) => Promise<APIRequestContext>;
}>({
  db: async ({}, use) => {
    if (!isolatedRecette()) throw Error("Base fictive locale requise.");
    const db = postgres(process.env.DATABASE_URL!, { max: 1 });
    try { await use(db); } finally { await db.end(); }
  },
  admin: async ({ db }, use, info) => {
    const account = { id: fixtureId(info.title + ":admin"), email: `admin-${fixtureId(info.title).slice(0,8)}@example.test`, secret: adminSecret };
    await db`insert into users(id,email,password_hash,role,otp_cipher) values(${account.id},${account.email},${await bcrypt.hash(password,10)},'admin',${sealOtp(account.secret)})`;
    try { await use(account); } finally {
      await db`delete from audit where actor=${account.id}`;
      await db`delete from sessions where user_id=${account.id}`;
      await db`delete from users where id=${account.id}`;
    }
  },
  agent: async ({ db }, use, info) => {
    const account = { id: fixtureId(info.title + ":agent"), email: `agent-${fixtureId(info.title).slice(0,8)}@example.test` };
    await db`insert into users(id,email,password_hash,role) values(${account.id},${account.email},${await bcrypt.hash(password,10)},'agent')`;
    try { await use(account); } finally {
      await db`update quotes set agent_id=null where agent_id=${account.id}`;
      await db`delete from audit where actor=${account.id}`;
      await db`delete from agent_mfa_enrollments where user_id=${account.id}`;
      await db`delete from sessions where user_id=${account.id}`;
      await db`delete from users where id=${account.id}`;
    }
  },
  signIn: async ({}, use) => {
    await use(async (account, context, codeStep = step()) => {
      await context.addCookies([{ name: "arche_privacy", value: "v1.necessary", url: origin }]);
      const response = await context.request.post("/api/admin/login", { headers: jsonHeaders, data: {
        email: account.email, password, otp: account.secret ? otpCode(account.secret, codeStep) : undefined,
      } });
      expect(response.status(), await response.text()).toBe(200);
      return context.request;
    });
  },
});
