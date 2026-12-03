import "server-only";
import {SignJWT,jwtVerify} from "jose";
import {cookies} from "next/headers";
import {sql} from "drizzle-orm";
import {db} from "./db";
function key(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error("SESSION_SECRET invalide");return new TextEncoder().encode(s);}
export async function loginToken(id:string){return new SignJWT({}).setProtectedHeader({alg:"HS256"}).setSubject(id).setIssuedAt().setExpirationTime("8h").sign(key());}
export async function current(){try{const t=(await cookies()).get("arche_session")?.value;if(!t)return null;const {payload}=await jwtVerify(t,key(),{algorithms:["HS256"]});const r=await db().execute(sql`select id,email,role from users where id=${payload.sub} and active=true`);return r[0] as {id:string;email:string;role:string}??null;}catch{return null;}}
export function sameOrigin(req:Request){const origin=req.headers.get("origin");return !!origin&&origin===new URL(process.env.SITE_URL||req.url).origin;}
