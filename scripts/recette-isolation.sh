#!/usr/bin/env bash
set -euo pipefail
# Ne jamais pointer cette recette vers la base ou les hôtes réels.
node --input-type=module - <<'JS'
const url=new URL(process.env.DATABASE_URL ?? "");
if (process.env.ARCHE_RECETTE!=="1" || process.env.PUBLIC_LAUNCH!=="0" || process.env.PUBLIC_INDEXING!=="0" ||
    !["localhost","127.0.0.1","[::1]"].includes(url.hostname) || url.username!=="arche" || url.pathname!=="/arche_recette") process.exit(1);
JS
export ARCHE_HOST_ISOLATION=1
export SITE_URL=https://arche-public.example.test
export ADMIN_ORIGIN=https://arche-prive.example.test
export ADMIN_ACCESS_ISSUER=https://synthetic-fixture.cloudflareaccess.com
export ADMIN_ACCESS_AUDIENCE="$(printf 'a%.0s' {1..64})"
export ARCHE_EDGE_SECRET="$(printf 'b%.0s' {1..64})"
server_log="$(mktemp)"
pnpm exec next start --hostname 127.0.0.1 --port 3001 > "$server_log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$server_log"' EXIT
for _ in {1..45}; do
  if curl -fsS http://127.0.0.1:3001/api/health >/dev/null 2>&1; then break; fi
  sleep 1
done
url="http://127.0.0.1:3001"
probe() {
  local expected="$1"; shift
  local got
  got="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$@")"
  test "$got" = "$expected" || { echo "Statut inattendu : $got, attendu : $expected"; exit 1; }
}
edge=(-H "x-arche-edge-proof: $ARCHE_EDGE_SECRET" -H "cf-connecting-ip: 192.0.2.1")
public=(-H "Host: arche-public.example.test")
private=(-H "Host: arche-prive.example.test")
probe 200 "$url/api/health"
probe 200 "${edge[@]}" "${public[@]}" "$url/"
probe 200 "${edge[@]}" "${public[@]}" "$url/api/services"
probe 404 "${edge[@]}" "${public[@]}" "$url/admin"
probe 404 "${edge[@]}" "${public[@]}" "$url/api/admin/login"
probe 404 "${edge[@]}" "${private[@]}" "$url/"
probe 404 "${edge[@]}" "${private[@]}" -H 'cf-access-jwt-assertion: forged' "$url/api/admin/export"
probe 404 "${public[@]}" "$url/"
probe 404 -H "Host: unrelated.example.test" "${edge[@]}" "$url/"
probe 404 -X POST "${edge[@]}" "${public[@]}" -H "Origin: $SITE_URL" -H 'Content-Type: application/json' --data '{}' "$url/api/admin/login"
echo "Frontière HTTP : 10 contrôles synthétiques réussis."

# Deuxième serveur de recette : mode Worker, Host Render attendu et deux secrets distincts.
export ARCHE_ADMIN_PROXY=1
export ARCHE_PROXY_ORIGIN_SECRET="$(printf 'c%.0s' {1..64})"
server_log2="$(mktemp)"
pnpm exec next start --hostname 127.0.0.1 --port 3002 > "$server_log2" 2>&1 &
pid2=$!
trap 'kill "$pid" "$pid2" 2>/dev/null || true; rm -f "$server_log" "$server_log2"' EXIT
for _ in {1..45}; do
  if curl -fsS http://127.0.0.1:3002/api/health >/dev/null 2>&1; then break; fi
  sleep 1
done
proxyurl="http://127.0.0.1:3002"
actual=(-H "Host: arche-business-preview.onrender.com")
proof=(-H "x-arche-proxy-proof: $ARCHE_PROXY_ORIGIN_SECRET" -H "x-arche-proxy-host: arche-prive.example.test")
probe 200 "$proxyurl/api/health"
probe 200 "${edge[@]}" "${public[@]}" "$proxyurl/"
probe 404 "${edge[@]}" "${public[@]}" "${proof[@]}" "$proxyurl/admin"
probe 404 "${actual[@]}" -H "x-forwarded-host: arche-prive.example.test" "$proxyurl/admin"
probe 404 "${actual[@]}" "${proof[@]}" "$proxyurl/admin"
probe 404 "${actual[@]}" "${proof[@]}" -H 'cf-access-jwt-assertion: forged' "$proxyurl/admin"
probe 404 "${private[@]}" "${edge[@]}" "$proxyurl/admin"
echo "Frontière Worker : 7 contrôles HTTP synthétiques réussis."
