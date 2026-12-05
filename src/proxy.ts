import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const admin = /^\/admin(?:\/|$)/.test(request.nextUrl.pathname);
  const csp = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'",
    admin ? "frame-src 'none'" : "frame-src https://www.google.com/maps https://maps.google.com/maps",
    "form-action 'self'", "img-src 'self' data: blob:", "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    `script-src 'self' 'nonce-${nonce}'${development ? " 'unsafe-eval'" : ""}`,
    `connect-src 'self'${development ? " ws:" : ""}`, "worker-src 'self' blob:",
  ].join("; ");
  const headers = new Headers(request.headers);
  // Next.js lit la politique de la requête pour marquer ses scripts d’hydratation.
  headers.set("Content-Security-Policy", csp);
  headers.set("x-arche-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|brand/|media/|illustrations/|favicon.ico|robots.txt|sitemap.xml|logo.svg|logo.webp).*)"],
};
