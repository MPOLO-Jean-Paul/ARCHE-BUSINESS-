import {db,rate} from "@/lib/db";
import {current,sameOrigin} from "@/lib/auth";
import {quoteRows} from "@/lib/admin-query";
import {csvRow} from "@/lib/csv";
import {BodyError,readJsonText} from "@/lib/request-body";
import {sql} from "drizzle-orm";
import bcrypt from "bcryptjs";
const privateHeaders={"Cache-Control":"no-store"};
const deny=(message:string,status:number)=>new Response(message,{status,headers:privateHeaders});
export async function GET(){
 const u=await current();
 if(!u)return deny("Connexion requise",401);
 if(u.role!=="admin")return deny("Interdit",403);
 return new Response("Confirmez votre mot de passe avant l’export.",{status:405,headers:{...privateHeaders,Allow:"POST"}});
}
export async function POST(req:Request){
 if(!sameOrigin(req))return deny("Origine refusée",403);
 const u=await current();
 if(!u)return deny("Connexion requise",401);
 if(u.role!=="admin")return deny("Interdit",403);
 try{
  if(!await rate("export:global",60,300)||!await rate("export-confirm:"+u.id,5,300))return deny("Trop de demandes. Réessayez plus tard.",429);
  const raw=await readJsonText(req,4096);
  let input:unknown;try{input=JSON.parse(raw);}catch{return deny("Requête invalide",400);}
  const password=input&&typeof input==="object"&&"password" in input?input.password:null;
  if(typeof password!=="string"||!password||Buffer.byteLength(password)>72)return deny("Confirmation requise",400);
  const [account]=await db().execute(sql`select password_hash,otp_cipher from users where id=${u.id} and active=true and role='admin'`);
  if(!account||!account.otp_cipher||!await bcrypt.compare(password,String(account.password_hash)))return deny("Confirmation refusée",401);
  const rows=await quoteRows(u,Object.fromEntries(new URL(req.url).searchParams),5000);
  const data=[csvRow(["Référence","Statut","Nom","Téléphone","Service","Origine","Destination","Date"]),...rows.map(r=>{const d=r.data as Record<string,unknown>;return csvRow([r.reference,r.status,d.name,d.phone,d.service,d.origin,d.destination,r.created_at]);})].join("\r\n");
  // Journal minimal : ni filtre, ni nom, ni téléphone, ni contenu du fichier.
  await db().transaction(async t=>{
   const valid=await t.execute(sql`select u.id from users u join sessions s on s.user_id=u.id where u.id=${u.id} and u.active=true and u.role='admin' and u.password_hash=${account.password_hash} and s.id=${u.sid} and s.expires_at>now() for update of u,s`);
   if(!valid.length)throw Error("Session modifiée");
   await t.execute(sql`insert into audit(actor,action,entity) values(${u.id},'export CSV',${"volume:"+rows.length})`);
  });
  return new Response("\uFEFF"+data,{headers:{...privateHeaders,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=arche-devis.csv"}});
 }catch(e){if(e instanceof BodyError)return deny(e.message,e.status);return deny("Export indisponible ou session modifiée.",503);}
}
