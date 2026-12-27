// Entrées fiables : Host exact, preuve d'origine injectée par Cloudflare,
// assertion Access signée (jamais les en-têtes e-mail/IP fournis librement).
import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

type Environment = Readonly<Record<string, string | undefined>>;
type Config = { publicOrigin: string; adminOrigin: string; issuer: string; audience: string; edgeSecret: string; proxySecret: string | null };
export const RENDER_ORIGIN_HOST = "arche-business-preview.onrender.com";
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
  const proxySecret = env.ARCHE_ADMIN_PROXY === "1" ? env.ARCHE_PROXY_ORIGIN_SECRET ?? "" : null;
  if (!publicOrigin || !adminOrigin || adminOrigin === publicOrigin || !issuer ||
      !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(new URL(issuer).hostname) ||
      !/^[a-f0-9]{64}$/.test(audience) || !/^[a-f0-9]{64}$/.test(edgeSecret) ||
      (proxySecret !== null && (!/^[a-f0-9]{64}$/.test(proxySecret) || proxySecret === edgeSecret))) return null;
  return { publicOrigin, adminOrigin, issuer, audience, edgeSecret, proxySecret };
}
function proof(supplied: string | null, secret: string) {
  return /^[a-f0-9]{64}$/.test(supplied ?? "") && timingSafeEqual(Buffer.from(supplied!), Buffer.from(secret));
}
function cleanIp(value: string | null) { return value && isIP(value) ? value : null; }
// A public Transform Rule never supplies this second secret. Never trust
// X-Forwarded-Host, nor x-arche-proxy-host on an ordinary public request.
function authenticatedHost(headers: Headers, config: Config) {
  const actualHost = headers.get("host")?.toLowerCase();
  const adminHost = new URL(config.adminOrigin).host;
  const publicHost = new URL(config.publicOrigin).host;
  if (actualHost === publicHost && proof(headers.get("x-arche-edge-proof"),config.edgeSecret)) {
    return {host:publicHost,trustedIp:cleanIp(headers.get("cf-connecting-ip"))};
  }
  if (config.proxySecret !== null) {
    if (actualHost !== RENDER_ORIGIN_HOST || headers.get("x-arche-proxy-host") !== adminHost ||
        !proof(headers.get("x-arche-proxy-proof"),config.proxySecret)) return null;
    return {host:adminHost,trustedIp:cleanIp(headers.get("x-arche-proxy-ip"))};
  }
  if (actualHost === adminHost && proof(headers.get("x-arche-edge-proof"),config.edgeSecret))
    return {host:adminHost,trustedIp:cleanIp(headers.get("cf-connecting-ip"))};
  return null;
}
export function privateSurfaceHost(headers: Headers, env: Environment = process.env) {
  if (!strictIsolation(env)) return false;
  const config = configuration(env);
  return config !== null && authenticatedHost(headers,config)?.host === new URL(config.adminOrigin).host;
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
const privateMedia = (path: string) => { try { return /^\/api\/media\/connexion\/?$/i.test(decodeURIComponent(path)); } catch { return true; } };
const privateStatic = (path: string, method: string) => /^(GET|HEAD)$/.test(method) && /^\/_next\/static\/[a-zA-Z0-9_./-]+$/.test(path) && !path.includes("..") && !path.endsWith(".map");
const publicMedia = (path: string, method: string) => /^(GET|HEAD)$/.test(method) &&
  /^\/api\/(?:media\/[^/]+|annuaire\/image\/[^/]+|actualites\/[^/]+\/media)\/?$/i.test(path);

export async function authorizeSurface(path: string, method: string, headers: Headers, env: Environment = process.env, verify = verifyAccessAssertion): Promise<Boundary> {
  if (!strictIsolation(env)) return { allowed: true, admin: isAdminPath(path), privateRoot: false, trustedIp: null, subject: null };
  // Render's readiness probe must remain usable. It contains no account information.
  if (path === "/api/health" && /^(GET|HEAD)$/.test(method)) return { allowed: true, admin: false, privateRoot: false, trustedIp: null, subject: null };
  const config = configuration(env);
  if (!config) return deny;
  const effective = authenticatedHost(headers, config);
  if (!effective) return deny;
  const {host,trustedIp} = effective;
  if (host === new URL(config.publicOrigin).host) return isAdminPath(path) || privateMedia(path) ? deny : { allowed: true, admin: false, privateRoot: false, trustedIp, subject: null };
  if (host !== new URL(config.adminOrigin).host) return deny;
  const privateRoot = path === "/" && /^(GET|HEAD)$/.test(method);
  if (!privateRoot && !isAdminPath(path) && !publicMedia(path, method) && !privateStatic(path,method)) return deny;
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
    if (!config) return false;
    const effective = authenticatedHost(request.headers,config);
    const expected = adminRoute ? config.adminOrigin : config.publicOrigin;
    return effective?.host === new URL(expected).host && origin === expected;
  } catch { return false; }
}

// Une session d’application émise derrière Access ne se transfère pas vers un autre compte Access.
export function sessionAccessMatches(claim: unknown, subject: string | null, env: Environment = process.env) {
  return !strictIsolation(env) || (typeof claim === "string" && subject !== null && claim === subject);
}
