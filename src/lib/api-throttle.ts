// Limites partagées entre processus/instances via la table PostgreSQL limits.
// Les routes dynamiques sont regroupées pour éviter une clé par identifiant URL.
import { createHmac } from "node:crypto";
import type { Boundary } from "./surface-boundary";
type Plan = { bucket: string; global: number; identity: number; burst: number; seconds: number };
export function throttlePlan(path: string, method: string): Plan | null {
  if (path === "/api/health") return null;
  if (!/^\/api(?:\/|$)/i.test(path)) return {bucket:"page",global:1200,identity:160,burst:25,seconds:60};
  if (/^\/api\/admin\/(?:login|initialisation|mfa|password)\/?$/i.test(path)) return { bucket:"auth", global:90, identity:12, burst:4, seconds:60 };
  if (/^\/api\/admin(?:\/|$)/i.test(path)) return { bucket:"staff", global:600, identity:120, burst:20, seconds:60 };
  if (!/^(GET|HEAD)$/.test(method)) return { bucket:"submit-"+(path === "/api/devis" ? "quote" : path === "/api/partenariats" ? "partner" : path === "/api/temoignages" ? "review" : path === "/api/actualites/abonnement" ? "subscription" : "other"), global:180, identity:12, burst:4, seconds:60 };
  return { bucket:"read", global:1500, identity:240, burst:35, seconds:60 };
}
type Rate = (key: string, maximum: number, seconds: number) => Promise<boolean>;
export async function checkThrottle(path: string, method: string, boundary: Extract<Boundary,{allowed:true}>, rate: Rate, secret: string) {
  const plan = throttlePlan(path,method);
  if (!plan) return { allowed:true, retryAfter:0 };
  const prefix = `edge:${plan.bucket}`;
  // Les identifiants bruts ne sont jamais des clés de base. Les en-têtes IP
  // non authentifiés n'atteignent pas trustedIp. La limite globale reste active.
  const digest = (value: string) => createHmac("sha256",secret).update(prefix + "\0" + value).digest("hex");
  for (const identity of [boundary.trustedIp && "ip:"+boundary.trustedIp, boundary.subject && "access:"+boundary.subject]) {
    if (!identity) continue;
    const key = prefix+":"+digest(identity);
    if (!await rate(key+":s",plan.burst,1)) return {allowed:false,retryAfter:1};
    if (!await rate(key+":m",plan.identity,plan.seconds)) return {allowed:false,retryAfter:plan.seconds};
  }
  if (!await rate(prefix+":global",plan.global,plan.seconds)) return {allowed:false,retryAfter:plan.seconds};
  return {allowed:true,retryAfter:0};
}
