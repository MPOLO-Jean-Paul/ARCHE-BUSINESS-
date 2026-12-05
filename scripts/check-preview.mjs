import { performance } from "node:perf_hooks";

const [address, mode] = process.argv.slice(2);
const origin = new URL(address ?? "invalid");
const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
if (mode === "--local" ? !loopback : origin.protocol !== "https:") throw Error("Indiquer un aperçu HTTPS ou un serveur isolé avec --local.");

for (const route of ["/", "/", "/services", "/tarifs", "/contact", "/devis", "/api/health"]) {
  const start = performance.now();
  const response = await fetch(new URL(route, origin), { signal: AbortSignal.timeout(10000) });
  const body = await response.text();
  if (!response.ok) throw Error(`${route} HTTP ${response.status}`);
  if (route === "/api/health" && JSON.parse(body).mode !== "preview") throw Error("Mode aperçu attendu.");
  if (route === "/devis" && !body.includes("Préparer sur WhatsApp")) throw Error("La préparation WhatsApp est absente.");
  if (route === "/" && /\/media\/(hero-retrait|fret-aerien|fret-maritime|cargo|electronique)\.webp/.test(body)) throw Error("Un ancien visuel IA est encore référencé.");
  console.log(`${route} HTTP ${response.status} · ${Math.round(performance.now() - start)} ms · ${Buffer.byteLength(body)} octets HTML/JSON`);
}
