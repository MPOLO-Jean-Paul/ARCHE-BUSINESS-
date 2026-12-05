import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {performance} from "node:perf_hooks";
import {setTimeout as delay} from "node:timers/promises";
import {once} from "node:events";
import {join} from "node:path";

if(process.env.CI!=="true"||process.env.PUBLIC_LAUNCH!=="0"||process.env.PUBLIC_INDEXING!=="0"||process.env.DATABASE_URL||process.env.SITE_URL!=="http://127.0.0.1:3100"){
 throw Error("Exercice réservé au runner fictif fermé sans base réelle.");
}
async function server(port,database,exercise){
 const origin="http://127.0.0.1:"+port;
 const env={...process.env,SITE_URL:origin,DATABASE_URL:database||"",PUBLIC_LAUNCH:"0",PUBLIC_INDEXING:"0"};
 const child=spawn(process.execPath,[join(process.cwd(),"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{env,stdio:["ignore","ignore","ignore"]});
 const exit=once(child,"exit");
 const started=performance.now();
 try{
  let response;
  for(let attempt=0;attempt<40;attempt++){
   if(child.exitCode!==null)throw Error("Serveur arrêté prématurément");
   try{response=await fetch(origin+"/api/health",{signal:AbortSignal.timeout(1500)});break;}catch{await delay(250);}
  }
  assert.ok(response,"Serveur non disponible au démarrage");
  console.log("Démarrage local et première réponse (ms): "+Math.round(performance.now()-started));
  await exercise(origin,response);
 }finally{
  if(child.exitCode===null){child.kill("SIGTERM");await Promise.race([exit,delay(5000)]);}
  if(child.exitCode===null)child.kill("SIGKILL");
 }
}
async function publicPreview(origin,health){
 assert.equal(health.status,200);
 assert.deepEqual(await health.json(),{status:"ok",application:"arche-business",mode:"preview"});
 assert.match(health.headers.get("cache-control")||"",/no-store/);
 for(const path of ["/","/services","/tarifs","/devis","/partenariat","/contact"]){
  const t=performance.now();const res=await fetch(origin+path,{signal:AbortSignal.timeout(10000)});const html=await res.text();
  assert.equal(res.status,200,path);assert.match(html,/<h1/);assert.match(html,/name="robots" content="noindex, nofollow"/);assert.doesNotMatch(html,/rel="canonical"/);
  console.log(path+" : "+Math.round(performance.now()-t)+" ms, "+Buffer.byteLength(html)+" octets HTML");
 }
 const robots=await fetch(origin+"/robots.txt");assert.match(await robots.text(),/Disallow:\s*\//);
 const sitemap=await fetch(origin+"/sitemap.xml");assert.doesNotMatch(await sitemap.text(),/<loc>/);
 for(const path of ["/api/devis","/api/partenariats"]){
  const res=await fetch(origin+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:"{}"});
  assert.equal(res.status,503,path);
 }
 const admin=await fetch(origin+"/admin");assert.match(await admin.text(),/Base de données indisponible/);
 console.log("Aperçu fermé : aucune collecte, aucune indexation, catalogue disponible.");
}
await server(3100,null,publicPreview);
await server(3100,null,async(origin,health)=>{
 assert.equal(health.status,200);assert.equal((await fetch(origin+"/",{signal:AbortSignal.timeout(10000)})).status,200);
 console.log("Redémarrage local : disponibilité confirmée.");
});
await server(3101,"postgres://arche:ci-only-password@127.0.0.1:6543/arche_unavailable",async(origin,health)=>{
 assert.equal(health.status,503);assert.equal((await health.json()).status,"unavailable");
 assert.match(health.headers.get("cache-control")||"",/no-store/);
 console.log("Base fictive indisponible : réponse 503 sans donnée réelle.");
});
