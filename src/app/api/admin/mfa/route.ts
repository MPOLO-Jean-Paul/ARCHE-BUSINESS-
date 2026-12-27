import {sessionCookieName,sessionCookieOptions} from "@/lib/surface-boundary";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { actorRate } from "@/lib/actor-rate";
import { consumeFreshOtp, current, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { sealOtp, verifyOtp } from "@/lib/otp";
import { BodyError, readJsonText } from "@/lib/request-body";

const otp = z.string().regex(/^\d{6}$/);
const payload = z.discriminatedUnion("action", [
  z.object({ action: z.literal("issue"), id: z.uuid(), otp }),
  z.object({ action: z.literal("enroll"), code: z.string().regex(/^[a-f0-9]{64}$/i), password: z.string().min(1).max(72), secret: z.string().regex(/^[A-Z2-7]{32}$/), otp }),
]);
const hashCode = (code: string) => createHash("sha256").update(code.toLowerCase()).digest("hex");
const failure = (error: string, status: number) => NextResponse.json({ error }, { status, ...(status === 429 ? {headers:{"Retry-After":"3600"}} : {}) });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return failure("Origine refusée.", 403);
  const user = await current();
  if (!user) return failure("Connexion requise.", 401);
  try {
    if (!await actorRate("mfa", user, 4, 12)) return failure("Trop de tentatives. Réessayez plus tard.", 429);
    const result = payload.safeParse(JSON.parse(await readJsonText(request, 4096)));
    if (!result.success) return failure("Vérifiez les champs et les codes.", 400);
    const data = result.data;
    if (data.action === "issue") {
      if (user.role !== "admin" || !user.mfa || user.id === data.id) return failure("Action réservée aux administrateurs.", 403);
      const code = randomBytes(32).toString("hex");
      const saved = await db().transaction(async transaction => {
        if (!await consumeFreshOtp(transaction, user, data.otp)) return false;
        const [agent] = await transaction.execute(sql`update users set otp_cipher=null, otp_last_step=-1 where id=${data.id} and active and role='agent' returning id`);
        if (!agent) return false;
        await transaction.execute(sql`delete from sessions where user_id=${data.id}`);
        await transaction.execute(sql`
          insert into agent_mfa_enrollments(user_id,code_hash,expires_at) values(${data.id},${hashCode(code)},now()+interval '24 hours')
          on conflict(user_id) do update set code_hash=excluded.code_hash,expires_at=excluded.expires_at`);
        await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'renouvellement MFA agent',${data.id})`);
        return true;
      });
      return saved ? NextResponse.json({ ok: true, code }, { headers: { "Cache-Control": "no-store" } }) : failure("Agent indisponible ou code de sécurité déjà utilisé. Attendez le code suivant.", 403);
    }
    if (user.role !== "agent" || user.enrolled || Buffer.byteLength(data.password) > 72) return failure("Enrôlement indisponible.", 403);
    const [owner] = await db().execute(sql`select password_hash from users where id=${user.id} and active`);
    if (!owner || !await bcrypt.compare(data.password, String(owner.password_hash))) return failure("Mot de passe ou code invalide.", 403);
    const step = verifyOtp(data.secret, data.otp);
    if (step === null) return failure("Code de l’application invalide.", 400);
    const saved = await db().transaction(async transaction => {
      const [account] = await transaction.execute(sql`
        select id from users where id=${user.id} and active and role='agent' and otp_cipher is null
        and password_hash=${owner.password_hash} and exists(select 1 from sessions s where s.id=${user.sid} and s.user_id=users.id and s.expires_at>now()) for update`);
      if (!account) return false;
      const [code] = await transaction.execute(sql`
        delete from agent_mfa_enrollments where user_id=${user.id} and code_hash=${hashCode(data.code)} and expires_at>now() returning user_id`);
      if (!code) return false;
      await transaction.execute(sql`update users set otp_cipher=${sealOtp(data.secret)},otp_last_step=${step} where id=${user.id}`);
      await transaction.execute(sql`delete from sessions where user_id=${user.id}`);
      await transaction.execute(sql`insert into audit(actor,action,entity) values(${user.id},'MFA agent activé',${user.id})`);
      return true;
    });
    if (!saved) return failure("Code d’enrôlement invalide ou expiré.", 403);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookieName(),"",{...sessionCookieOptions(),maxAge:0});
    return response;
  } catch (error) {
    if (error instanceof BodyError) return failure(error.message, error.status);
    if (error instanceof SyntaxError) return failure("Format invalide.", 400);
    return failure("Opération indisponible.", 503);
  }
}
