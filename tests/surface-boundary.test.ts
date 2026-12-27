import { describe,it,expect } from "vitest";
import { generateKeyPair, SignJWT } from "jose";
import { authorizeSurface, mutationOriginAllowed, verifyAccessAssertion, sessionCookieName, sessionAccessMatches, isAdminPath } from "../src/lib/surface-boundary";
import { checkThrottle, throttlePlan } from "../src/lib/api-throttle";
const env = {ARCHE_HOST_ISOLATION:"1",SITE_URL:"https://public.example.test",ADMIN_ORIGIN:"https://admin.example.test",ADMIN_ACCESS_ISSUER:"https://fixture.cloudflareaccess.com",ADMIN_ACCESS_AUDIENCE:"a".repeat(64),ARCHE_EDGE_SECRET:"b".repeat(64)};
const headers = (host: string, values: Record<string,string> = {}) => new Headers({"host":host,"x-arche-edge-proof":env.ARCHE_EDGE_SECRET,"cf-connecting-ip":"192.0.2.1",...values});
describe("Isolement des hôtes",()=>{
 it("bloque ancien /admin et API privée sans redirection, même avec assertion",async()=>{
  for (const p of ["/admin","/admin/compte","/api/admin/login","/api/admin/export","/%61dmin","/api/%61dmin/login","/api/media/connexion","/api/media/%63onnexion"]) {
   expect((await authorizeSurface(p,"GET",headers("public.example.test",{"cf-access-jwt-assertion":"forged"}),env)).allowed).toBe(false);
  }
  expect(isAdminPath("/administer")).toBe(false);
 });
 it("refuse l’origine directe et les en-têtes proxy non authentifiés",async()=>{
  expect((await authorizeSurface("/","GET",new Headers({host:"admin.example.test","cf-access-authenticated-user-email":"owner@example.test","cf-connecting-ip":"192.0.2.1"}),env)).allowed).toBe(false);
  expect((await authorizeSurface("/api/devis","POST",headers("origin.example.test"),env)).allowed).toBe(false);
  expect((await authorizeSurface("/","GET",headers("public.example.test",{"x-arche-edge-proof":"c".repeat(64)}),env)).allowed).toBe(false);
  expect((await authorizeSurface("/","GET",headers("public.example.test"),{...env,ADMIN_ACCESS_AUDIENCE:""})).allowed).toBe(false);
  expect((await authorizeSurface("/api/health","GET",new Headers({host:"origin.example.test"}),env)).allowed).toBe(true);
 });
 it("conserve la vitrine et formulaires, ne fait confiance à l’IP que derrière la preuve",async()=>{
  const result=await authorizeSurface("/api/devis","POST",headers("public.example.test",{"x-forwarded-for":"203.0.113.5"}),env);
  expect(result).toMatchObject({allowed:true,admin:false,trustedIp:"192.0.2.1"});
  expect(await authorizeSurface("/","GET",headers("public.example.test"),{ARCHE_HOST_ISOLATION:"0"})).toMatchObject({allowed:true,trustedIp:null});
 });
 it("exige une vraie signature JWT, audience et émetteur; accès admin et racine conditionnels",async()=>{
  const {privateKey,publicKey}=await generateKeyPair("RS256");
  const other=await generateKeyPair("RS256");
  const sign=(aud:string,issuer=env.ADMIN_ACCESS_ISSUER,key=privateKey)=>new SignJWT({}).setProtectedHeader({alg:"RS256"}).setSubject("fixture-owner").setIssuer(issuer).setAudience(aud).setIssuedAt().setExpirationTime("2m").sign(key);
  const verify=(token:string,issuer:string,aud:string)=>verifyAccessAssertion(token,issuer,aud,async()=>publicKey);
  for (const token of ["forged",await sign("wrong"),await sign(env.ADMIN_ACCESS_AUDIENCE,"https://other.cloudflareaccess.com"),await sign(env.ADMIN_ACCESS_AUDIENCE,env.ADMIN_ACCESS_ISSUER,other.privateKey)]) {
   expect((await authorizeSurface("/","GET",headers("admin.example.test",{"cf-access-jwt-assertion":token}),env,verify)).allowed).toBe(false);
  }
  const token=await sign(env.ADMIN_ACCESS_AUDIENCE);
  const h=headers("admin.example.test",{"cf-access-jwt-assertion":token});
  expect(await authorizeSurface("/","GET",h,env,verify)).toMatchObject({allowed:true,admin:true,privateRoot:true,subject:"fixture-owner"});
  expect(await authorizeSurface("/api/admin/login","POST",h,env,verify)).toMatchObject({allowed:true,admin:true});
  expect(await authorizeSurface("/api/media/logo","GET",h,env,verify)).toMatchObject({allowed:true,admin:true});
  expect(await authorizeSurface("/_next/static/chunks/private.js","GET",h,env,verify)).toMatchObject({allowed:true,admin:true});
  expect((await authorizeSurface("/_next/static/chunks/private.js.map","GET",h,env,verify)).allowed).toBe(false);
  expect(await authorizeSurface("/api/media/connexion","GET",h,env,verify)).toMatchObject({allowed:true,admin:true});
  expect((await authorizeSurface("/api/devis","POST",h,env,verify)).allowed).toBe(false);
 });
 it("CSRF exact même origine et cookies sans Domain",()=>{
  const req=(host:string,path:string,origin:string)=>new Request("https://"+host+path,{method:"POST",headers:headers(host,{origin,"sec-fetch-site":"same-origin"})});
  expect(mutationOriginAllowed(req("admin.example.test","/api/admin/login",env.ADMIN_ORIGIN),env)).toBe(true);
  expect(mutationOriginAllowed(req("public.example.test","/api/admin/login",env.SITE_URL),env)).toBe(false);
  expect(mutationOriginAllowed(req("admin.example.test","/api/admin/login",env.SITE_URL),env)).toBe(false);
  expect(mutationOriginAllowed(req("public.example.test","/api/devis",env.SITE_URL),env)).toBe(true);
  expect(sessionCookieName(env)).toBe("__Host-arche_session");
  expect(sessionAccessMatches("first","second",env)).toBe(false);
  expect(sessionAccessMatches(undefined,"first",env)).toBe(false);
  expect(sessionAccessMatches("first","first",env)).toBe(true);
  expect(sessionAccessMatches(undefined,null,{ARCHE_HOST_ISOLATION:"0"})).toBe(true);
 });
});
describe("Limites d’API",()=>{
 it("regroupe les IDs dynamiques et plafonne avant lecture du corps",async()=>{
  expect(throttlePlan("/api/admin/media/123","GET")).toEqual(throttlePlan("/api/admin/media/456","GET"));
  const counters=new Map<string,number>();
  const rate=async(key:string,max:number)=>{const hits=(counters.get(key)??0)+1;counters.set(key,hits);return hits<=max};
  const boundary={allowed:true as const,admin:false,privateRoot:false,trustedIp:"192.0.2.1",subject:null};
  for(let i=0;i<4;i++)expect((await checkThrottle("/api/devis","POST",boundary,rate,"test")).allowed).toBe(true);
  expect(await checkThrottle("/api/devis","POST",boundary,rate,"test")).toEqual({allowed:false,retryAfter:1});
  expect([...counters.keys()].every(k=>!k.includes("192.0.2.1"))).toBe(true);
  expect((await checkThrottle("/api/devis","POST",{...boundary,trustedIp:"192.0.2.2"},rate,"test")).allowed).toBe(true);
 });
 it("conserve un plafond partagé même sans IP fiable et exempt uniquement health",async()=>{
  const boundary={allowed:true as const,admin:false,privateRoot:false,trustedIp:null,subject:null};
  const keys:string[]=[];
  expect(await checkThrottle("/api/partenariats","POST",boundary,async key=>{keys.push(key);return false},"test")).toEqual({allowed:false,retryAfter:60});
  expect(keys).toEqual(["edge:submit-partner:global"]);
  expect(throttlePlan("/api/health","GET")).toBeNull();
 });
});

describe("Mode sans domaine Render supplémentaire",()=>{
 const proxyEnv={...env,ARCHE_ADMIN_PROXY:"1",ARCHE_PROXY_ORIGIN_SECRET:"c".repeat(64)};
 const proxyHeaders=headers("arche-business-preview.onrender.com",{"x-arche-proxy-proof":proxyEnv.ARCHE_PROXY_ORIGIN_SECRET,"x-arche-proxy-host":"admin.example.test","x-arche-proxy-ip":"192.0.2.7","cf-access-jwt-assertion":"fixture"});
 const verify=async(token:string)=>token==="fixture"?"fixture-subject":null;
 it("seul le Worker avec preuve DISTINCTE peut reconstruire l’hôte privé",async()=>{
  expect(await authorizeSurface("/","GET",proxyHeaders,proxyEnv,verify)).toMatchObject({allowed:true,admin:true,privateRoot:true,trustedIp:"192.0.2.7",subject:"fixture-subject"});
  const req=(h:Headers)=>new Request("https://arche-business-preview.onrender.com/api/admin/login",{method:"POST",headers:new Headers([...h,["origin",env.ADMIN_ORIGIN]])});
  expect(mutationOriginAllowed(req(proxyHeaders),proxyEnv)).toBe(true);
  for(const h of [
    headers("arche-business-preview.onrender.com",{"x-arche-proxy-host":"admin.example.test","cf-access-jwt-assertion":"fixture"}),
    headers("arche-business-preview.onrender.com",{"x-arche-proxy-proof":env.ARCHE_EDGE_SECRET,"x-arche-proxy-host":"admin.example.test","cf-access-jwt-assertion":"fixture"}),
    headers("arche-business-preview.onrender.com",{"x-arche-proxy-proof":proxyEnv.ARCHE_PROXY_ORIGIN_SECRET,"x-arche-proxy-host":"unknown.example.test","cf-access-jwt-assertion":"fixture"}),
    headers("public.example.test",{"x-arche-proxy-proof":proxyEnv.ARCHE_PROXY_ORIGIN_SECRET,"x-arche-proxy-host":"admin.example.test","cf-access-jwt-assertion":"fixture"}),
    headers("admin.example.test",{"cf-access-jwt-assertion":"fixture"})
  ]){
   expect((await authorizeSurface("/api/admin/login","POST",h,proxyEnv,verify)).allowed).toBe(false);
   expect(mutationOriginAllowed(req(h),proxyEnv)).toBe(false);
  }
  expect(await authorizeSurface("/","GET",headers("public.example.test",{"x-arche-proxy-proof":"ignored","x-arche-proxy-host":"admin.example.test"}),proxyEnv,verify)).toMatchObject({allowed:true,admin:false});
  expect((await authorizeSurface("/","GET",proxyHeaders,{...proxyEnv,ARCHE_PROXY_ORIGIN_SECRET:env.ARCHE_EDGE_SECRET},verify)).allowed).toBe(false);
 });
});
