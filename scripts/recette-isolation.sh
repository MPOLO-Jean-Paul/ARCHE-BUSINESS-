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
# Parcourir toutes les ressources générées, y compris celles qui ne figurent
# dans aucune page publique. Un identifiant de fichier connu n'accorde pas l'accès.
node --input-type=module - <<'JS'
import {readdirSync,readFileSync} from "node:fs";
import {request} from "node:http";
const origin="http://127.0.0.1:3001", headers={Host:"arche-public.example.test","x-arche-edge-proof":process.env.ARCHE_EDGE_SECRET,"cf-connecting-ip":"192.0.2.1"};
const fetch=(url,{headers})=>new Promise((resolve,reject)=>{
  const req=request(url,{headers},res=>{const parts=[];res.on("data",chunk=>parts.push(chunk));res.on("end",()=>resolve({status:res.statusCode,ok:res.statusCode>=200&&res.statusCode<300,text:async()=>Buffer.concat(parts).toString("utf8")}));res.on("error",reject)});
  req.setTimeout(10000,()=>req.destroy(Error("Délai dépassé")));req.on("error",reject);req.end();
});
const publicPaths=new Set(JSON.parse(readFileSync(".next/arche-public-assets.json","utf8")));
const files=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?files(dir+"/"+x.name):[dir+"/"+x.name]);
const pattern=/(?:\/admin(?:\/|["'\x60\s?]|$)|\/api\/admin(?:\/|["'\x60\s?]|$)|arche-prive\.example\.test|admin-arche\.jp-services\.org)/i;
let publicChecks=0, deniedChecks=0;
for(const file of files(".next/static")){
  const path=file.slice(".next/".length), allowed=publicPaths.has(path);
  const response=await fetch(origin+"/_next/"+path,{headers});
  if(response.status!==(allowed?200:404)) throw Error(path+" : "+response.status+" attendu "+(allowed?200:404));
  if(allowed){
    if(/\.(?:css|js)$/.test(path)&&pattern.test(await response.text()))throw Error("Lien privé : "+path);
    publicChecks++;
  } else { deniedChecks++; }
}
for(const path of ["/","/services","/tarifs","/contact","/actualites","/a-propos","/partenariat","/devis","/confidentialite","/cookies","/donnees","/securite","/robots.txt","/sitemap.xml"]){
  const response=await fetch(origin+path,{headers});
  if(!response.ok || pattern.test(await response.text()))throw Error("Réponse publique non conforme : "+path+" ("+response.status+")");
}
const privateMedia=await fetch(origin+"/api/media/connexion",{headers});
if(privateMedia.status!==404)throw Error("Image privée accessible");
console.log("Livraison publique : "+publicChecks+" fichiers publics, "+deniedChecks+" fichiers privés refusés, pages/métadonnées et média vérifiés.");
JS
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
