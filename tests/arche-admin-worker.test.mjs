import {describe,it,expect} from "vitest";
import {generateKeyPair,SignJWT} from "jose";
import {handleAdminProxy,verifyWorkerAccess} from "../workers/arche-admin-proxy.mjs";

const env={ADMIN_ORIGIN:"https://fixture-arche.jp-services.org",ADMIN_ACCESS_ISSUER:"https://fixture.cloudflareaccess.com",ADMIN_ACCESS_AUDIENCE:"a".repeat(64),ARCHE_PROXY_ORIGIN_SECRET:"c".repeat(64)};
const upstream="https://arche-business-preview.onrender.com";
async function credentials(){
 const {privateKey,publicKey}=await generateKeyPair("RS256");
 const sign=async(audience=env.ADMIN_ACCESS_AUDIENCE,expiry="2m")=>new SignJWT({}).setProtectedHeader({alg:"RS256"}).setSubject("fixture-user").setIssuer(env.ADMIN_ACCESS_ISSUER).setAudience(audience).setIssuedAt().setExpirationTime(expiry).sign(privateKey);
 return {sign,verify:(token,issuer,aud)=>verifyWorkerAccess(token,issuer,aud,async()=>publicKey)};
}
describe("Worker Arche d’administration sans domaine Render en plus",()=>{
 it("n’appelle jamais l’origin sur hôte inattendu, chemins publics, JWT absent/faux/expiré et origine CSRF",async()=>{
  const {sign,verify}=await credentials(), token=await sign();
  let calls=0;const fetchUpstream=async()=>{calls++;return new Response("unreachable")};
  const call=(url,opts={})=>handleAdminProxy(new Request(url,opts),env,{verify,fetchUpstream});
  const h={"cf-access-jwt-assertion":token};
  for(const req of [
    call("https://fixture-arche.workers.dev/",{headers:h}),
    call(env.ADMIN_ORIGIN+"/api/devis",{headers:h}),
    call(env.ADMIN_ORIGIN+"/https://evil.example.test",{headers:h}),
    call(env.ADMIN_ORIGIN+"/admin%2fcompte",{headers:h}),
    call(env.ADMIN_ORIGIN+"/admin"),
    call(env.ADMIN_ORIGIN+"/admin",{headers:{"cf-access-jwt-assertion":"fake"}}),
    call(env.ADMIN_ORIGIN+"/admin",{headers:{"cf-access-jwt-assertion":await sign("other-audience")}}),
    call(env.ADMIN_ORIGIN+"/admin",{headers:{"cf-access-jwt-assertion":await sign(env.ADMIN_ACCESS_AUDIENCE,"1 second ago")}}),
    call(env.ADMIN_ORIGIN+"/api/admin/login",{method:"POST",headers:{...h,origin:"https://other.example.test"},body:"{}"}),
    call(env.ADMIN_ORIGIN+"/_next/image?url=https://evil.example.test/photo.png",{headers:h})
  ])expect((await req).status).toBe(404);
  expect(calls).toBe(0);
 });
 it("origin fixe, preuve privée distincte, en-têtes forcés, session host-only et corps transmis",async()=>{
  const {sign,verify}=await credentials(), token=await sign();
  let observed;
  const fetchUpstream=async(target,init)=>{observed={target,init,body:await new Response(init.body).text()};return new Response("ok",{headers:{"Set-Cookie":"__Host-arche_session=test; Path=/; HttpOnly; Secure; SameSite=Strict","x-arche-proxy-proof":"must-not-leak","Access-Control-Allow-Origin":"*"}})};
  const response=await handleAdminProxy(new Request(env.ADMIN_ORIGIN+"/api/admin/login?return=interne",{method:"POST",headers:{
   "cf-access-jwt-assertion":token,"cf-connecting-ip":"192.0.2.1",cookie:"CF_Authorization=private; other=value; __Host-arche_session=client; arche_privacy=v1.necessary",authorization:"Bearer never-forward",
   origin:env.ADMIN_ORIGIN,"content-type":"application/json","x-arche-proxy-proof":"attacker","x-arche-proxy-host":"evil.test","x-arche-proxy-ip":"203.0.113.77","x-forwarded-host":"evil.test"
  },body:"{}"}),env,{verify,fetchUpstream});
  expect(response.status).toBe(200);
  expect(observed.target).toBe(upstream+"/api/admin/login?return=interne");
  expect(observed.init.redirect).toBe("manual");
  expect(observed.body).toBe("{}");
  const h=observed.init.headers;
  expect(h.get("x-arche-proxy-host")).toBe(new URL(env.ADMIN_ORIGIN).host);
  expect(h.get("x-arche-proxy-proof")).toBe(env.ARCHE_PROXY_ORIGIN_SECRET);
  expect(h.get("x-arche-proxy-ip")).toBe("192.0.2.1");
  expect(h.get("x-forwarded-host")).toBeNull();
  expect(h.get("authorization")).toBeNull();
  expect(h.get("cookie")).toBe("__Host-arche_session=client; arche_privacy=v1.necessary");
  expect(response.headers.get("set-cookie")).toContain("__Host-arche_session=test");
  expect(response.headers.get("x-arche-proxy-proof")).toBeNull();
  expect(response.headers.get("access-control-allow-origin")).toBeNull();
  expect(response.headers.get("cache-control")).toContain("no-store");
 });
 it("réécrit les redirections locales sans divulguer l’origine, refuse les redirections externes et Domain cookie",async()=>{
  const {sign,verify}=await credentials(),token=await sign();
  const request=new Request(env.ADMIN_ORIGIN+"/",{headers:{"cf-access-jwt-assertion":token}});
  const fetchUpstream=async()=>new Response(null,{status:302,headers:{location:upstream+"/admin/compte","set-cookie":"__Host-arche_session=bad; Path=/; Secure; HttpOnly; SameSite=Strict; Domain=jp-services.org"}});
  const response=await handleAdminProxy(request,env,{verify,fetchUpstream});
  expect(response.status).toBe(302);expect(response.headers.get("location")).toBe(env.ADMIN_ORIGIN+"/admin/compte");expect(response.headers.get("set-cookie")).toBeNull();
  const unknown=await handleAdminProxy(request,env,{verify,fetchUpstream:async()=>new Response(null,{status:302,headers:{location:"https://evil.example.test/"}})});
  expect(unknown.status).toBe(502);expect(unknown.headers.get("location")).toBeNull();
 });
 it("ressources Next locales autorisées, sans ouvrir des routes publiques",async()=>{
  const {sign,verify}=await credentials(),token=await sign();
  let targets=[];
  const fetchUpstream=async target=>{targets.push(target);return new Response("resource")};
  for(const path of ["/_next/static/chunks/a-%5Bid%5D.js","/_next/image?url=%2Flogo.webp&w=128&q=75","/api/media/logo"])expect((await handleAdminProxy(new Request(env.ADMIN_ORIGIN+path,{headers:{"cf-access-jwt-assertion":token}}),env,{verify,fetchUpstream})).status).toBe(200);
  expect(targets.every(target=>new URL(target).origin===upstream)).toBe(true);
 });
});
