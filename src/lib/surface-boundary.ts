// Entrées fiables : Host exact, preuve d'origine injectée par Cloudflare,
// assertion Access signée (jamais les en-têtes e-mail/IP fournis librement).
import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

type Environment = Readonly<Record<string, string | undefined>>;
type Config = { publicOrigin: string; adminOrigin: string; issuer: string; audience: string; edgeSecret: string };
export const isAdminPath = (path: string) => {
  try { return /^\/(?:admin|api\/admin)(?:\/|$)/i.test(decodeURIComponent(path).replaceAll("\\","/")); } catch { return true; }
};
export const strictIsolation = (env: Environment = process.env) => env.ARCHE_HOST_ISOLATION === "1";
export const sessionCookieName = (env: Environment = process.env) => strictIsolation(env) ? "__Host-arche_session" : "arche_session";
export const sessionCookieOptions = () => ({httpOnly:true,secure:process.env.NODE_ENV === "production" || strictIsolation(),sameSite:"strict" as const,path:"/"});

function exactOrigin(value: string | undefined) {
  try { const url = new URL(value ?? ""); return url.protocol === "https:" && !url.username && !url.password && !url.port && url.pathname === "/" && !url.search && !url.hash ? url.origin : null; } catch { return null; }
}
export function adminOrigin(env: Environment = process.env) {
  return strictIsolation(env) ? exactOrigin(env.ADMIN_ORIGIN) : (env.SITE_URL || null);
}
function configuration(env: Environment): Config | null {
  const publicOrigin = exactOrigin(env.SITE_URL), adminOrigin = exactOrigin(env.ADMIN_ORIGIN);
  const issuer = exactOrigin(env.ADMIN_ACCESS_ISSUER);
  const audience = env.ADMIN_ACCESS_AUDIENCE ?? "", edgeSecret = env.ARCHE_EDGE_SECRET ?? "";
  if (!publicOrigin || !adminOrigin || adminOrigin === publicOrigin || !issuer ||
      !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(new URL(issuer).hostname) ||
      !/^[a-f0-9]{64}$/.test(audience) || !/^[a-f0-9]{64}$/.test(edgeSecret)) return null;
  return { publicOrigin, adminOrigin, issuer, audience, edgeSecret };
}
function proof(headers: Headers, config: Config) {
  const supplied = headers.get("x-arche-edge-proof") ?? "";
  return /^[a-f0-9]{64}$/.test(supplied) && timingSafeEqual(Buffer.from(supplied), Buffer.from(config.edgeSecret));
}
function cleanIp(headers: Headers) {
  const value = headers.get("cf-connecting-ip") ?? "";
  return isIP(value) ? value : null;
}
const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export async function verifyAccessAssertion(token: string, issuer: string, audience: string, key?: JWTVerifyGetKey): Promise<string | null> {
  try {
    if (!token || token.length > 8192) return null;
    let verifier = key;
    if (!verifier) {
      if (!keys.has(issuer)) keys.set(issuer, createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer), { timeoutDuration: 3000 }));
      verifier = keys.get(issuer)!;
    }
    const { payload } = await jwtVerify(token, verifier, { issuer, audience, algorithms: ["RS256"], requiredClaims: ["sub", "exp", "iat"] });
    return typeof payload.sub === "string" && payload.sub.length > 0 && payload.sub.length <= 256 ? payload.sub : null;
  } catch { return null; }
}

export type Boundary = { allowed: false } | { allowed: true; admin: boolean; privateRoot: boolean; trustedIp: string | null; subject: string | null };
const deny = { allowed: false } as const;
const publicMedia = (path: string, method: string) => /^(GET|HEAD)$/.test(method) &&
  /^\/api\/(?:media\/[^/]+|annuaire\/image\/[^/]+|actualites\/[^/]+\/media)\/?$/i.test(path);

export async function authorizeSurface(path: string, method: string, headers: Headers, env: Environment = process.env, verify = verifyAccessAssertion): Promise<Boundary> {
  if (!strictIsolation(env)) return { allowed: true, admin: isAdminPath(path), privateRoot: false, trustedIp: null, subject: null };
  // Render's readiness probe must remain usable. It contains no account information.
  if (path === "/api/health" && /^(GET|HEAD)$/.test(method)) return { allowed: true, admin: false, privateRoot: false, trustedIp: null, subject: null };
  const config = configuration(env);
  if (!config || !proof(headers, config)) return deny;
  const host = headers.get("host")?.toLowerCase();
  const trustedIp = cleanIp(headers);
  if (host === new URL(config.publicOrigin).host) return isAdminPath(path) ? deny : { allowed: true, admin: false, privateRoot: false, trustedIp, subject: null };
  if (host !== new URL(config.adminOrigin).host) return deny;
  const privateRoot = path === "/" && /^(GET|HEAD)$/.test(method);
  if (!privateRoot && !isAdminPath(path) && !publicMedia(path, method)) return deny;
  const subject = await verify(headers.get("cf-access-jwt-assertion") ?? "", config.issuer, config.audience);
  return subject ? { allowed: true, admin: true, privateRoot, trustedIp, subject } : deny;
}

export function mutationOriginAllowed(request: Request, env: Environment = process.env, adminRoute = isAdminPath(new URL(request.url).pathname)) {
  try {
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    if (!origin || (site && site !== "same-origin" && site !== "none")) return false;
    if (!strictIsolation(env)) {
      if (!env.SITE_URL && env.NODE_ENV === "production") return false;
      return origin === new URL(env.SITE_URL || request.url).origin;
    }
    const config = configuration(env);
    if (!config || !proof(request.headers, config)) return false;
    const expected = adminRoute ? config.adminOrigin : config.publicOrigin;
    return request.headers.get("host")?.toLowerCase() === new URL(expected).host && origin === expected;
  } catch { return false; }
}

// Une session d’application émise derrière Access ne se transfère pas vers un autre compte Access.
export function sessionAccessMatches(claim: unknown, subject: string | null, env: Environment = process.env) {
  return !strictIsolation(env) || (typeof claim === "string" && subject !== null && claim === subject);
}
