// Worker Cloudflare privé : aucun domaine upstream choisi par le client.
import {createRemoteJWKSet,jwtVerify} from "jose";
const UPSTREAM="https://arche-business-preview.onrender.com";
const noCache={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const unavailable=()=>new Response(null,{status:502,headers:noCache});
const denied=()=>new Response(null,{status:404,headers:{...noCache,"Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"}});
const knownKeys=new Map();
function origin(value) {
  try {const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.pathname==="/"&&!u.search&&!u.hash?u.origin:null;} catch{return null;}
}
function config(env){
  const admin=origin(env.ADMIN_ORIGIN), issuer=origin(env.ADMIN_ACCESS_ISSUER),audience=env.ADMIN_ACCESS_AUDIENCE,secret=env.ARCHE_PROXY_ORIGIN_SECRET;
  if(!admin||!issuer||!new URL(admin).hostname.endsWith(".jp-services.org")||!/^[-a-z0-9]+\.cloudflareaccess\.com$/.test(new URL(issuer).hostname)||!/^[a-f0-9]{64}$/.test(audience??"")||!/^[a-f0-9]{64}$/.test(secret??""))return null;
  return {admin,issuer,audience,secret};
}
export async function verifyWorkerAccess(token,issuer,audience,key){
  try {
    if(!token||token.length>8192)return null;
    if(!key){if(!knownKeys.has(issuer))knownKeys.set(issuer,createRemoteJWKSet(new URL("/cdn-cgi/access/certs",issuer),{timeoutDuration:3000}));key=knownKeys.get(issuer);}
    const {payload}=await jwtVerify(token,key,{issuer,audience,algorithms:["RS256"],requiredClaims:["sub","exp","iat"]});
    return typeof payload.sub==="string"&&payload.sub.length>0&&payload.sub.length<=256?payload.sub:null;
  }catch{return null;}
}
function allowedPath(path,method) {
  if(!["GET","HEAD","POST","PATCH","DELETE"].includes(method))return false;
  let decoded;try{decoded=decodeURIComponent(path);}catch{return false;}
  if(/%(?:2f|5c|25)/i.test(path)||decoded.includes("\\")||decoded.includes("//")||/(?:^|\/)\.\.?(?:\/|$)/.test(decoded))return false;
  const read=method==="GET"||method==="HEAD";
  if(read&&path==="/")return true;
  if(/^\/admin(?:\/|$)/.test(path))return read;
  if(/^\/api\/admin(?:\/|$)/.test(path))return true;
  return read&&(/^\/api\/(?:media\/[^/]+|annuaire\/image\/[^/]+|actualites\/[^/]+\/media)\/?$/.test(path)||
    /^\/(?:_next\/(?:static\/|image$)|brand\/|media\/|illustrations\/|logo\.(?:svg|webp)$|favicon\.ico$)/.test(path));
}
function responseHeaders(raw){
  const result=new Headers(raw);
  // Keep the strict app session only; never relay a parent-domain or Access cookie.
  const cookieList=typeof raw.getSetCookie==="function"?raw.getSetCookie():typeof raw.getAll==="function"?raw.getAll("Set-Cookie"):[raw.get("set-cookie")].filter(Boolean);
  result.delete("set-cookie");
  for(const cookie of cookieList)if(/^__Host-arche_session=/i.test(cookie)&&/;\s*secure(?:;|$)/i.test(cookie)&&/;\s*httponly(?:;|$)/i.test(cookie)&&/;\s*path=\/(?:;|$)/i.test(cookie)&&/;\s*samesite=strict(?:;|$)/i.test(cookie)&&!/;\s*domain=/i.test(cookie))result.append("set-cookie",cookie);
  // The origin must not leak secret/proxy metadata, or enable cross-origin requests.
  for(const name of [...result.keys()])if(/^(?:x-arche-(?:edge|proxy)|cf-access-|x-middleware-|access-control-)/i.test(name))result.delete(name);
  for(const [k,v] of Object.entries(noCache))result.set(k,v);
  return result;
}
function appCookies(raw) {
  return (raw??"").split(";").map(part=>part.trim()).filter(part=>/^(?:__Host-arche_session|arche_privacy)=[^;\r\n]*$/.test(part)).join("; ");
}
export async function handleAdminProxy(request,env,{verify=verifyWorkerAccess,fetchUpstream=fetch}={}){
  const c=config(env);
  if(!c)return denied();
  const url=new URL(request.url), method=request.method.toUpperCase();
  if(url.origin!==c.admin||!allowedPath(url.pathname,method))return denied();
  if(url.pathname==="/_next/image"){
    // Next Image may request only the existing local image catalogue.
    const value=url.searchParams.get("url")??"";
    if(!/^\/(?:media\/|brand\/|illustrations\/|logo\.(?:svg|webp)$)/.test(value)||value.includes("..")||value.includes("\\\\"))return denied();
  }
  const assertion=request.headers.get("cf-access-jwt-assertion")??"";
  if(!await verify(assertion,c.issuer,c.audience))return denied();
  if(!["GET","HEAD"].includes(method)&&request.headers.get("origin")!==c.admin)return denied();
  // Reconstruct only needed headers. Never relay Access cookies, authorization,
  // forwarded host, or any proxy headers a browser attempts to inject.
  const outgoing=new Headers();
  const forward=["accept","accept-language","content-type","content-length","if-none-match","if-modified-since","range","origin","sec-fetch-site","rsc","next-router-state-tree","next-router-prefetch","next-url","next-router-segment-prefetch"];
  for(const name of forward){const value=request.headers.get(name);if(value!==null)outgoing.set(name,value);}
  const cookies=appCookies(request.headers.get("cookie"));if(cookies)outgoing.set("cookie",cookies);
  outgoing.set("cf-access-jwt-assertion",assertion);
  outgoing.set("x-arche-proxy-host",new URL(c.admin).host);
  outgoing.set("x-arche-proxy-proof",c.secret);
  const ip=request.headers.get("cf-connecting-ip");if(ip&&/^[0-9a-f:.]{2,45}$/i.test(ip))outgoing.set("x-arche-proxy-ip",ip);
  const target=new URL(UPSTREAM);target.pathname=url.pathname;target.search=url.search;
  try {
    const init={method,headers:outgoing,redirect:"manual",cf:{cacheEverything:false,cacheTtl:0}};
    if(!["GET","HEAD"].includes(method)){init.body=request.body;init.duplex="half";}
    const upstream=await fetchUpstream(target.toString(),init);
    const headers=responseHeaders(upstream.headers);
    // Only known host/path redirects. Never follow an upstream redirect with
    // the origin secret, never expose its onrender address to the browser.
    const location=headers.get("location");
    if(location){
      const destination=new URL(location,target);
      if(!["https:","http:"].includes(destination.protocol)||destination.username||destination.password||destination.port||(destination.host!==new URL(UPSTREAM).host&&destination.host!==new URL(c.admin).host))return unavailable();
      if(!allowedPath(destination.pathname,"GET"))return unavailable();
      destination.protocol=new URL(c.admin).protocol;destination.host=new URL(c.admin).host;
      headers.set("location",destination.toString());
    }
    return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers});
  }catch{return unavailable();}
}
export default {fetch(request,env){return handleAdminProxy(request,env);}};
