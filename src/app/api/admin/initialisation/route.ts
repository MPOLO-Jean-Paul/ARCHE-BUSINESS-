import {BodyError,readJsonText} from "@/lib/request-body";
import {NextResponse as N} from "next/server";
import {sql} from "drizzle-orm";import bcrypt from "bcryptjs";import {z} from "zod";
import {db,rate} from "@/lib/db";import {allowedAdminMutation} from "@/lib/auth";import {sealOtp,verifyOtp} from "@/lib/otp";import {validSetupCode} from "@/lib/setup-code";
const reply=(data:object,status=200)=>N.json(data,{status,headers:{"Cache-Control":"private, no-store",...(status===429?{"Retry-After":"900"}:{})}});
export async function POST(req:Request){if(!await allowedAdminMutation(req))return reply({error:"Origine refusée."},403);if(!process.env.DATABASE_URL||!process.env.ADMIN_SETUP_HASH)return reply({error:"Initialisation indisponible."},404);try{
const raw=await readJsonText(req,4096);if(raw.length>4096)return reply({error:"Demande trop longue."},413);
const parsed=z.object({code:z.string().regex(/^[a-f0-9]{64}$/i),email:z.email().max(150),password:z.string().min(14).refine(s=>Buffer.byteLength(s)<=72),secret:z.string().regex(/^[A-Z2-7]{32}$/),otp:z.string().regex(/^\d{6}$/)}).safeParse(JSON.parse(raw));
if(!parsed.success)return reply({error:"Vérifiez les champs et le mot de passe (14 caractères minimum, 72 octets maximum)."},400);
const d=parsed.data;
if(!await rate("admin-setup-attempt",20,900))return reply({error:"Trop de tentatives. Réessayez plus tard."},429);
if(!validSetupCode(d.code,process.env.ADMIN_SETUP_HASH,process.env.ADMIN_SETUP_EXPIRES))return reply({error:"Code d’activation invalide ou expiré."},403);
if((await db().execute(sql`select 1 from users limit 1`)).length)return reply({error:"L’initialisation a déjà été effectuée."},409);
if(!await rate("admin-setup",12,900))return reply({error:"Trop de tentatives. Réessayez plus tard."},429);
const step=verifyOtp(d.secret,d.otp);if(step===null)return reply({error:"Code de l’application d’authentification invalide."},400);
const hash=await bcrypt.hash(d.password,12);const cipher=sealOtp(d.secret);
const created=await db().transaction(async t=>{await t.execute(sql`lock table users in share row exclusive mode`);if((await t.execute(sql`select 1 from users limit 1`)).length)return false;if(!validSetupCode(d.code,process.env.ADMIN_SETUP_HASH,process.env.ADMIN_SETUP_EXPIRES))return false;const rows=await t.execute(sql`insert into users(email,password_hash,role,otp_cipher,otp_last_step) values(${d.email.toLowerCase()},${hash},'admin',${cipher},${step}) returning id`);await t.execute(sql`insert into audit(actor,action,entity) values(${String(rows[0].id)},'initialisation administrateur',${String(rows[0].id)})`);return true;});
return created?reply({ok:true},201):reply({error:"Initialisation déjà effectuée ou expirée."},409);
}catch(e){if(e instanceof BodyError)return reply({error:e.message},e.status);return reply({error:"Initialisation impossible. Vérifiez les informations."},400);}}
