import postgres from "postgres";
import {sealOtp,verifyOtp,openOtp} from "../src/lib/otp";
const {DATABASE_URL,AGENT_EMAIL,AGENT_TOTP_SECRET,AGENT_TOTP_CODE,AGENT_MFA_ACTION,AGENT_MFA_TICKET}=process.env;
if(!DATABASE_URL||!AGENT_EMAIL||!AGENT_TOTP_SECRET||!AGENT_TOTP_CODE||!AGENT_MFA_TICKET||!/^[A-Za-z0-9-]{3,64}$/.test(AGENT_MFA_TICKET)||!["enroll","recover"].includes(AGENT_MFA_ACTION||""))throw Error("Enrôlement ou récupération supervisée : paramètres incomplets.");
if(!/^[A-Z2-7]{32}$/.test(AGENT_TOTP_SECRET))throw Error("Secret TOTP de 160 bits au format Base32 requis.");
const step=verifyOtp(AGENT_TOTP_SECRET,AGENT_TOTP_CODE);
if(step===null)throw Error("Le code de validation doit correspondre à la nouvelle application TOTP.");
const cipher=sealOtp(AGENT_TOTP_SECRET);
const db=postgres(DATABASE_URL,{max:1});
try{
 await db.begin(async t=>{
  const [u]=await t`select id,otp_cipher from users where role='agent' and active=true and email=${AGENT_EMAIL.toLowerCase()} for update`;
  if(!u)throw Error("Agent actif introuvable.");
  if(AGENT_MFA_ACTION==="enroll"&&u.otp_cipher)throw Error("Agent déjà enrôlé : procédure de récupération requise.");
  if(AGENT_MFA_ACTION==="recover"&&!u.otp_cipher)throw Error("Enrôlement initial requis.");
  if(u.otp_cipher&&openOtp(String(u.otp_cipher))===AGENT_TOTP_SECRET)throw Error("Un nouveau secret est nécessaire.");
  await t`update users set otp_cipher=${cipher},otp_last_step=${step} where id=${u.id}`;
  await t`delete from sessions where user_id=${u.id}`;
  await t`insert into audit(actor,action,entity) values(null,${"MFA agent "+AGENT_MFA_ACTION+" ticket "+AGENT_MFA_TICKET},${u.id})`;
 });
 console.log("MFA agent configuré ; sessions révoquées. Utiliser le prochain code pour se reconnecter.");
}finally{await db.end();}
