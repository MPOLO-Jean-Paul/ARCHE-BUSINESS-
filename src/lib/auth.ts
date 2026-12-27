import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { authorizeSurface, mutationOriginAllowed, sessionCookieName, sessionAccessMatches } from "./surface-boundary";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { openOtp, verifyOtp } from "./otp";

type Session = { id: string; email: string; role: string; sid: string; mfa: boolean; enrolled: boolean };
type Executor = Pick<ReturnType<typeof db>, "execute">;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw Error("SESSION_SECRET invalide");
  return new TextEncoder().encode(secret);
}

export async function loginToken(id: string, expectedHash: string, cipher: string | null, step: number | null, accessSubject: string | null = null) {
  const sid = randomUUID();
  const token = await new SignJWT(accessSubject ? {accessSubject} : {}).setProtectedHeader({ alg: "HS256" }).setSubject(id).setJti(sid).setIssuedAt().setExpirationTime("8h").sign(key());
  return db().transaction(async transaction => {
    const [user] = await transaction.execute(sql`
      select role, otp_last_step from users where id=${id} and active and password_hash=${expectedHash}
      and otp_cipher is not distinct from ${cipher}::text for update`);
    if (!user || ((cipher !== null || user.role === "admin") && step === null)) return null;
    if (step !== null) {
      if (step <= Number(user.otp_last_step)) return null;
      await transaction.execute(sql`update users set otp_last_step=${step} where id=${id}`);
    }
    await transaction.execute(sql`delete from sessions where expires_at < now()`);
    await transaction.execute(sql`
      insert into sessions(id,user_id,expires_at,mfa_at)
      values(${sid},${id},now()+interval '8 hours',case when ${step !== null} then now() else null end)`);
    return token;
  });
}

export async function current(): Promise<Session | null> {
  try {
    const boundary = await authorizeSurface("/admin","GET",await headers());
    if (!boundary.allowed) return null;
    const token = (await cookies()).get(sessionCookieName())?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.jti || !payload.sub || !sessionAccessMatches(payload.accessSubject,boundary.subject)) return null;
    const [row] = await db().execute(sql`
      select u.id,u.email,u.role,s.id as sid,s.mfa_at is not null as mfa,u.otp_cipher is not null as enrolled
      from users u join sessions s on s.user_id=u.id
      where u.id=${payload.sub} and s.id=${payload.jti} and s.expires_at>now() and u.active
      and (u.role <> 'admin' or s.mfa_at is not null)`);
    return row ? row as Session : null;
  } catch {
    return null;
  }
}

export async function consumeFreshOtp(transaction: Executor, user: Session, otp: string) {
  if (!user.mfa) return false;
  const [row] = await transaction.execute(sql`
    select u.otp_cipher,u.otp_last_step from users u join sessions s on s.user_id=u.id
    where u.id=${user.id} and u.active and s.id=${user.sid} and s.expires_at>now() and s.mfa_at is not null
    for update of u`);
  if (!row?.otp_cipher) return false;
  const step = verifyOtp(openOtp(String(row.otp_cipher)), otp, Date.now(), Number(row.otp_last_step));
  if (step === null) return false;
  await transaction.execute(sql`update users set otp_last_step=${step} where id=${user.id}`);
  return true;
}

export function sameOrigin(request: Request) { return mutationOriginAllowed(request); }
export async function adminMutationAccess(request: Request) {
  if (!mutationOriginAllowed(request,process.env,true)) return null;
  const boundary = await authorizeSurface("/api/admin/login",request.method,request.headers);
  return boundary.allowed ? boundary : null;
}
export async function allowedAdminMutation(request: Request) { return !!await adminMutationAccess(request); }
