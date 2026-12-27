import { readFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeSurface, strictIsolation } from "@/lib/surface-boundary";
import { checkThrottle } from "@/lib/api-throttle";
import { rate } from "@/lib/db";

const noStore = { "Cache-Control":"private, no-store, max-age=0", "X-Robots-Tag":"noindex, nofollow", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff", "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'" };
let publicAssets: Set<string> | undefined;
function publiclyDelivered(path: string) {
  try { publicAssets ??= new Set(JSON.parse(readFileSync(join(process.cwd(),".next/arche-public-assets.json"),"utf8"))); return publicAssets.has(path.slice("/_next/".length)); } catch { return false; }
}
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const boundary = await authorizeSurface(path,request.method,request.headers);
  if (!boundary.allowed) return new NextResponse(null,{status:404,headers:noStore});
  if (path.startsWith("/_next/static/")) {
    if (path.endsWith(".map") || path.includes("..") || !/^(GET|HEAD)$/.test(request.method)) return new NextResponse(null,{status:404,headers:noStore});
    if (strictIsolation() && !boundary.admin && !publiclyDelivered(path)) return new NextResponse(null,{status:404,headers:noStore});
    const response = NextResponse.next();
    if (strictIsolation() && boundary.admin) for (const [key,value] of Object.entries(noStore)) response.headers.set(key,value);
    return response;
  }
  const api = /^\/api(?:\/|$)/i.test(path);
  if (api || strictIsolation()) {
    // All real APIs are covered, including invalid JSON attempts before their
    // route handlers. Legacy/local recipe doesn't need arbitrary test IPs.
    if (strictIsolation() && path !== "/api/health" && (!process.env.DATABASE_URL || (process.env.SESSION_SECRET?.length ?? 0) < 32)) return NextResponse.json({error:"Service momentanément indisponible."},{status:503,headers:noStore});
    if (path !== "/api/health" && process.env.DATABASE_URL && process.env.SESSION_SECRET) {
      try {
        const decision = await checkThrottle(path,request.method,boundary,rate,process.env.SESSION_SECRET);
        if (!decision.allowed) return NextResponse.json({error:"Trop de requêtes. Réessayez plus tard."},{status:429,headers:{...noStore,"Retry-After":String(decision.retryAfter)}});
      } catch {
        return NextResponse.json({error:"Service momentanément indisponible."},{status:503,headers:noStore});
      }
    }
    if (api) return NextResponse.next();
  }
  const nonce = randomBytes(18).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const admin = boundary.admin;
  const csp = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'",
    admin ? "frame-src 'none'" : "frame-src https://www.google.com/maps https://maps.google.com/maps",
    "form-action 'self'", "img-src 'self' data: blob:", "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    `script-src 'self' 'nonce-${nonce}'${development ? " 'unsafe-eval'" : ""}`,
    `connect-src 'self'${development ? " ws:" : ""}`, "worker-src 'self' blob:",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  headers.set("x-arche-nonce", nonce);
  const target = request.nextUrl.clone();
  if (boundary.privateRoot) target.pathname = "/admin";
  const response = boundary.privateRoot ? NextResponse.rewrite(target,{request:{headers}}) : NextResponse.next({request:{headers}});
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  if (admin && strictIsolation()) {
    response.headers.set("X-Robots-Tag","noindex, nofollow");
    response.headers.set("Referrer-Policy","no-referrer");
  }
  return response;
}
export const config = {
  matcher: ["/_next/static/:path*", "/((?!_next/|brand/|media/|illustrations/|favicon.ico|logo.svg|logo.webp).*)"],
};
