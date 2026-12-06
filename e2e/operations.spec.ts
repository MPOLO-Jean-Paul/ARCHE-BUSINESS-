import {test,expect,request} from "@playwright/test";
import {otpCode,sealOtp} from "../src/lib/otp";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const exec=promisify(execFile);
import postgres from "postgres";
import sharp from "sharp";
const origin="http://localhost:3000";
const headers={origin,"content-type":"application/json"};
const password="agent-test-password-123";
const fixtureKey=(n:number)=>"f1000000-0000-4000-8000-"+String(n).padStart(12,"0");
function isolatedDb(){
  const url=new URL(process.env.DATABASE_URL||"");
  if(!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/arche_test"||url.username!=="arche"||url.password!=="ci-only-password"||process.env.SITE_URL!==origin)throw Error("Recette autorisée uniquement sur PostgreSQL local jetable arche_test.");
  return postgres(url.toString(),{max:1});
}
async function scope(n:number, run:(s:{publicApi:Awaited<ReturnType<typeof request.newContext>>,admin:Awaited<ReturnType<typeof request.newContext>>,agent:Awaited<ReturnType<typeof request.newContext>>,db:ReturnType<typeof isolatedDb>,email:string,credentials:{email:string,password:string},data:{requestKey:string,name:string,phone:string,service:string,origin:string,destination:string,weight:string,description:string,consent:string}})=>Promise<void>){
  const db=isolatedDb();
  const publicApi=await request.newContext({baseURL:origin});
  const admin=await request.newContext({baseURL:origin});
  const agent=await request.newContext({baseURL:origin});
  const email="agent-case-"+n+"@example.test";
  const credentials={email:"admin-case-"+n+"@example.test",password:process.env.ADMIN_PASSWORD!};
  const data={requestKey:fixtureKey(n),name:"Client de recette "+n,phone:"+243999000"+String(n).padStart(3,"0"),service:"cargo",origin:"Origine test",destination:"Destination test",weight:"35",description:"Marchandise de test",consent:"yes"};
  try{
    await db`insert into users(email,password_hash,role,otp_cipher) select ${credentials.email},password_hash,'admin',otp_cipher from users where email=${process.env.ADMIN_EMAIL!}`;
    await run({publicApi,admin,agent,db,email,credentials,data});
  }finally{
    await Promise.allSettled([publicApi.dispose(),admin.dispose(),agent.dispose(),db.end()]);
  }
}
type Scope=Parameters<Parameters<typeof scope>[1]>[0];
async function login({admin,credentials}:Scope){
  const code=otpCode(process.env.ADMIN_TOTP_SECRET!,Math.floor(Date.now()/30000));
  expect((await admin.post("/api/admin/login",{headers,data:{...credentials,otp:code}})).status()).toBe(200);
  return code;
}
async function createQuote({publicApi,db,data}:Scope){
  const response=await publicApi.post("/api/devis",{headers,data});
  expect(response.status(),await response.text()).toBe(201);
  const ref=(await response.json()).reference as string;
  const [quote]=await db`select id,data,privacy_notice_version,jsonb_typeof(data) as kind from quotes where reference=${ref}`;
  expect(quote.kind).toBe("object");
  expect(quote.privacy_notice_version).toBe("2026-12-03");
  expect(quote.data).toMatchObject({name:data.name,weight:35});
  return {ref,quote};
}
async function createAgent({admin,db,email}:Scope){
  expect((await admin.patch("/api/admin",{headers,data:{kind:"createAgent",email,password}})).status()).toBe(200);
  const [user]=await db`select id from users where email=${email}`;
  return user;
}
test("Devis : validation, confirmation et idempotence",async()=>scope(1,async({publicApi,data})=>{
const invalid=await publicApi.post("/api/devis",{headers,data:{...data,weight:"29"}});expect(invalid.status()).toBe(400);
const first=await publicApi.post("/api/devis",{headers,data});expect(first.status(),await first.text()).toBe(201);const ref=(await first.json()).reference;expect(ref).toMatch(/^AB-/);
const retry=await publicApi.post("/api/devis",{headers,data});expect(retry.status()).toBe(200);expect((await retry.json()).reference).toBe(ref);
expect((await publicApi.post("/api/devis",{headers,data:{...data,description:"Modifiée"}})).status()).toBe(409);
expect((await publicApi.get("/api/admin/export")).status()).toBe(401);

}));
test("Accès distincts par rôle et attribution",async()=>scope(2,async(s)=>{
 const {publicApi,admin,agent,credentials,email}=s;
 expect((await admin.post("/api/admin/login",{headers,data:credentials})).status()).toBe(401);
 const code=await login(s);
 expect((await publicApi.post("/api/admin/login",{headers,data:{...credentials,otp:code}})).status()).toBe(401);
 const user=await createAgent(s);
 const {ref,quote}=await createQuote(s);
expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(200);
expect((await agent.get("/api/admin/export")).status()).toBe(403);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).ok()).toBeFalsy();
expect((await admin.patch("/api/admin",{headers,data:{kind:"assign",id:quote.id,agent:user.id}})).status()).toBe(200);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).status()).toBe(200);
expect((await admin.get("/api/admin/export")).status()).toBe(405);
const confirmation={headers,data:{password:credentials.password}};
const searched=await admin.post("/api/admin/export?q="+encodeURIComponent(ref),confirmation);expect(searched.status()).toBe(200);expect(await searched.text()).toContain(ref);
const unmatched=await admin.post("/api/admin/export?q=aucune-reference-de-recette",confirmation);expect(unmatched.status()).toBe(200);expect(await unmatched.text()).not.toContain(ref);
const csv=await admin.post("/api/admin/export",confirmation);expect(csv.status()).toBe(200);expect(await csv.text()).toContain("Client de recette");
}));
test("Navigation administrative mobile et bureau",async({page},info)=>scope(3,async(s)=>{
 const {admin,email}=s;
 await login(s);await createAgent(s);const {ref}=await createQuote(s);
 await page.context().addCookies((await admin.storageState()).cookies);
 await page.setViewportSize({width:393,height:852});
 await test.step("Tableau de bord",async()=>{
  await page.goto("/admin");await expect(page.getByRole("heading",{name:"Tableau de bord",exact:true})).toBeVisible();
  await expect(page.locator(".admin-metrics .admin-metric")).toHaveCount(4);await expect(page.locator(".admin-activity-day")).toHaveCount(7);
 });
 await test.step("Demandes et prestations",async()=>{
  await page.goto("/admin/demandes?q="+encodeURIComponent(ref));await expect(page.locator(".admin-request-record")).toHaveCount(1);
  await page.goto("/admin/prestations");await expect(page.locator(".admin-service-edit")).toHaveCount(10);
 });
 await test.step("Agents",async()=>{await page.goto("/admin/agents");await expect(page.getByText(email,{exact:true})).toBeVisible();});
 await test.step("Menu mobile et annuaire",async()=>{
  await page.goto("/admin");
  const menu=page.getByRole("button",{name:"Menu administratif"});await expect(menu).toBeVisible();await menu.click();
  const drawer=page.locator("#admin-drawer");await expect(drawer).toBeVisible();
  await drawer.getByRole("link",{name:"Partenaires",exact:true}).click();
  await expect(page).toHaveURL(/admin\/annuaire#partenaires$/);
  await expect(drawer).toBeHidden();
  const add=page.locator("#partenaires .directory-add > summary");
  await expect(add).toBeVisible();await expect(add).toContainText("Ajouter un partenaire");await add.click({timeout:5000});
  await expect(page.getByLabel("Date de début du partenariat")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.screenshot({path:info.outputPath("admin-annuaire-mobile.png"),fullPage:true});
 });
 await test.step("Bureau",async()=>{
  await page.setViewportSize({width:1440,height:900});await expect(page.locator(".admin-workspace-sidebar")).toBeVisible();
  await page.screenshot({path:info.outputPath("admin-annuaire-desktop.png"),fullPage:true});
 });
}));
test("Annuaire : modération, images et publication",async()=>scope(4,async(s)=>{
 const {publicApi,admin,agent,db,email}=s;
 await login(s);await createAgent(s);
 expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(200);
const entryForm={kind:"member",name:"Membre de recette",subtitle:"Logistique",position:"1",published:"on",authorized:"on"};
expect((await agent.post("/api/admin/annuaire",{headers:{origin},multipart:entryForm})).status()).toBe(403);
const picture=await sharp({create:{width:16,height:16,channels:3,background:"#ffffff"}}).png().toBuffer();
const member=await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{...entryForm,image:{name:"test.png",mimeType:"image/png",buffer:picture}}});expect(member.status(),await member.text()).toBe(200);const memberId=(await member.json()).id;
expect(await (await publicApi.get("/a-propos")).text()).toContain("Membre de recette");
const publicImage=await publicApi.get("/api/annuaire/image/"+memberId);expect(publicImage.status()).toBe(200);expect(publicImage.headers()["content-type"]).toContain("image/webp");expect((await sharp(await publicImage.body()).metadata()).format).toBe("webp");
expect((await publicApi.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(404);
expect((await admin.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(200);
expect((await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{id:memberId,kind:"member",name:"Membre de recette",subtitle:"Logistique",position:"1"}})).status()).toBe(200);
expect((await publicApi.get("/api/annuaire/image/"+memberId)).status()).toBe(404);expect((await admin.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(200);
const application={requestKey:fixtureKey(104),organization:"Partenaire de recette",contactName:"Contact privé de recette",email:"partenaire@example.test",phone:"+243999000009",sector:"Logistique",message:"Proposition de collaboration pour la recette.",consent:"yes"};
expect((await publicApi.post("/api/partenariats",{headers,data:application})).status()).toBe(201);
expect((await publicApi.post("/api/partenariats",{headers,data:application})).status()).toBe(200);
expect((await publicApi.post("/api/partenariats",{headers,data:{...application,message:"Une proposition modifiée."}})).status()).toBe(409);
expect((await publicApi.post("/api/partenariats",{headers,data:"{"})).status()).toBe(400);
const [app]=await db`select id from partner_applications where request_key=${application.requestKey}`;
expect((await agent.patch("/api/admin/annuaire",{headers,data:{id:app.id,action:"approve"}})).status()).toBe(403);
expect((await admin.patch("/api/admin/annuaire",{headers,data:{id:app.id,action:"approve"}})).status()).toBe(200);
const [partner]=await db`select id,published from directory_entries where name='Partenaire de recette'`;expect(partner.published).toBe(false);expect((await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{id:partner.id,kind:"partner",name:"Partenaire de recette",published:"on",authorized:"on"}})).status()).toBe(400);
expect(await (await publicApi.get("/")).text()).not.toContain("Partenaire de recette");
expect((await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{id:partner.id,kind:"partner",name:"Partenaire de recette",subtitle:"Logistique",description:"Collaboration logistique de recette.",partnershipStartedOn:"2026-01-15",position:"1",published:"on",authorized:"on",image:{name:"test.png",mimeType:"image/png",buffer:picture}}})).status()).toBe(200);
const home=await (await publicApi.get("/")).text();expect(home).toContain("Partenaire de recette");expect(home).not.toContain("Contact privé de recette");expect(home).not.toContain(application.email);
expect((await db`select partnership_started_on::text as start,published from directory_entries where id=${partner.id}`)[0]).toMatchObject({start:"2026-01-15",published:true});expect(await (await publicApi.get("/")).text()).toContain("Collaboration logistique de recette.");expect((await admin.patch("/api/admin/annuaire",{headers,data:{id:partner.id,action:"deleteEntry"}})).status()).toBe(200);
expect((await admin.patch("/api/admin/annuaire",{headers,data:{id:memberId,action:"deleteEntry"}})).status()).toBe(200);

}));
test("Compte : mot de passe, désactivation et révocation",async()=>scope(5,async(s)=>{
 const {admin,agent,email}=s;
 await login(s);const user=await createAgent(s);const {quote}=await createQuote(s);
 await admin.patch("/api/admin",{headers,data:{kind:"assign",id:quote.id,agent:user.id}});
 expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(200);
const nextPassword="agent-new-password-456";expect((await agent.post("/api/admin/password",{headers,data:{oldPassword:"incorrect",newPassword:nextPassword}})).status()).toBe(400);expect((await agent.post("/api/admin/password",{headers,data:{oldPassword:password,newPassword:nextPassword}})).status()).toBe(200);expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"clôturée"}})).status()).toBe(401);expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(401);expect((await agent.post("/api/admin/login",{headers,data:{email,password:nextPassword}})).status()).toBe(200);
expect((await admin.patch("/api/admin",{headers,data:{kind:"agentActive",id:user.id,active:false}})).status()).toBe(200);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"clôturée"}})).status()).toBe(401);
expect((await admin.delete("/api/admin",{headers})).status()).toBe(200);expect((await admin.get("/api/admin/export")).status()).toBe(401);

}));
test("Une demande saisie sur mobile est enregistrée sans publication automatique",async({page})=>{
const d=isolatedDb();
const email="recette-mobile@example.test";
const organization="Organisation fictive de recette mobile";
try{
 await page.setViewportSize({width:390,height:850});
 await page.context().addCookies([{name:"arche_privacy",value:"v1.necessary",url:origin}]);
 await page.goto("/");
 await page.locator("#partenaires").getByRole("link",{name:"Devenir partenaire",exact:true}).click();
 for(const [label,value] of [["Organisation ou entreprise",organization],["Nom du contact","Contact de recette"],["Secteur d’activité","Logistique"],["E-mail professionnel",email],["Téléphone / WhatsApp","+243999000009"],["Votre proposition","Collaboration fictive pour la recette."]])await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByRole("checkbox",{name:/J’ai lu/}).check();
 await page.getByRole("button",{name:"Envoyer ma demande"}).click();
 await expect(page.getByRole("heading",{name:"Demande reçue."})).toBeVisible();
 expect(await d`select organization,status from partner_applications where email=${email}`).toEqual([{organization,status:"pending"}]);
 await page.goto("/");await expect(page.locator("#partenaires")).not.toContainText(organization);
}finally{await d`delete from partner_applications where email=${email}`;await d.end();}
});

test("Initialisation non autorisée sans configuration dédiée",async({request})=>{const r=await request.post("/api/admin/initialisation",{headers:{origin,"content-type":"application/json"},data:{}});expect(r.status()).toBe(404);const page=await request.get("/admin/initialisation");expect(await page.text()).toContain("L’initialisation est indisponible");});

test("API : origine, formats, tailles et refus d'accès",async({request})=>{for(const path of ["/api/devis","/api/partenariats","/api/admin/login"]){expect((await request.post(path,{headers:{origin:"https://example.invalid","content-type":"application/json"},data:{}})).status()).toBe(403);expect((await request.post(path,{headers:{origin,"content-type":"text/plain"},data:"{}"})).status()).toBe(415);expect((await request.post(path,{headers,data:"x".repeat(21000)})).status()).toBe(413);}expect((await request.get("/api/admin/export")).status()).toBe(401);});

test("Agent enrôlé : authentification à deux facteurs et accès attribué",async()=>scope(6,async(s)=>{
 const {admin,agent,db,email}=s;
 await login(s);const user=await createAgent(s);const {quote}=await createQuote(s);
 const fixtureSecret="JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
 await db`update users set otp_cipher=${sealOtp(fixtureSecret)},otp_last_step=-1 where id=${user.id}`;
 expect((await admin.patch("/api/admin",{headers,data:{kind:"assign",id:quote.id,agent:user.id}})).status()).toBe(200);
 expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(401);
 const otp=otpCode(fixtureSecret,Math.floor(Date.now()/30000));
 expect((await agent.post("/api/admin/login",{headers,data:{email,password,otp}})).status()).toBe(200);
 expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).status()).toBe(200);
 expect((await agent.get("/api/admin/export")).status()).toBe(403);
}));

test("Exercice supervisé : enrôlement et récupération MFA fictifs",async()=>scope(7,async(s)=>{
 const {admin,agent,db,email}=s;
 await login(s);const user=await createAgent(s);const {quote}=await createQuote(s);
 expect((await admin.patch("/api/admin",{headers,data:{kind:"assign",id:quote.id,agent:user.id}})).status()).toBe(200);
 const first="JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",second="MFRGGZDFMZTWQ2LKMFRGGZDFMZTWQ2LK";
 const run=async(action:"enroll"|"recover",secret:string,ticket:string)=>{
  const step=Math.floor(Date.now()/30000);
  await exec("pnpm",["db:agent-mfa"],{env:{...process.env,AGENT_EMAIL:email,AGENT_TOTP_SECRET:secret,AGENT_TOTP_CODE:otpCode(secret,step),AGENT_MFA_ACTION:action,AGENT_MFA_TICKET:ticket},timeout:10000});
  return step;
 };
 await test.step("Enrôlement par la procédure opérateur",async()=>{
  expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(200);
  const step=await run("enroll",first,"CI-ENROLL-7");
  expect((await agent.get("/api/admin/export")).status()).toBe(401);
  expect((await agent.post("/api/admin/login",{headers,data:{email,password,otp:otpCode(first,step+1)}})).status()).toBe(200);
  expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).status()).toBe(200);
 });
 await test.step("Récupération avec nouvelle application et révocation",async()=>{
  const step=await run("recover",second,"CI-RECOVER-7");
  expect((await agent.get("/api/admin/export")).status()).toBe(401);
  expect((await agent.post("/api/admin/login",{headers,data:{email,password,otp:otpCode(second,step+1)}})).status()).toBe(200);
  expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"clôturée"}})).status()).toBe(200);
  const rows=await db`select action from audit where entity=${user.id} and action like 'MFA agent %' order by id`;
  expect(rows.map(r=>r.action)).toEqual(["MFA agent enroll ticket CI-ENROLL-7","MFA agent recover ticket CI-RECOVER-7"]);
 });
}));

test("Annuaire : pagination et recherche parcourent tous les dossiers fictifs",async({page})=>scope(11,async(s)=>{
 const {admin,db}=s;
 await login(s);
 await db`insert into directory_entries(kind,name,position)
   select 'member','Série pagination '||lpad(i::text,2,'0'),i from generate_series(1,21) as n(i)`;
 try{
  await page.context().addCookies((await admin.storageState()).cookies);
  await page.setViewportSize({width:393,height:852});
  await page.goto("/admin/annuaire");
  await page.getByRole("searchbox",{name:"Rechercher dans l’annuaire"}).fill("Serie pagination");
  await page.getByRole("button",{name:"Filtrer",exact:true}).click();
  const members=page.locator("#membres");
  await expect(members.locator(".directory-record")).toHaveCount(20);
  await expect(members.getByText("Page 1 sur 2 · 21")).toBeVisible();
  await members.getByRole("link",{name:"Suivante",exact:true}).click();
  await expect(members.locator(".directory-record")).toHaveCount(1);
  await expect(members.getByText("Série pagination 21",{exact:true})).toBeVisible();
  await expect(members.getByRole("link",{name:"Précédente",exact:true})).toBeVisible();
 }finally{
  await db`delete from directory_entries where name like 'Série pagination %'`;
 }
}));
