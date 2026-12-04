import {test,expect,request} from "@playwright/test";import {randomUUID} from "node:crypto";import {otpCode} from "../src/lib/otp";import postgres from "postgres";import sharp from "sharp";
const origin="http://localhost:3000";const headers={origin,"content-type":"application/json"};
test("devis, idempotence, droits, MFA, révocation",async({browser})=>{test.setTimeout(120000);const publicApi=await request.newContext({baseURL:origin});const admin=await request.newContext({baseURL:origin});const agent=await request.newContext({baseURL:origin});const db=postgres(process.env.DATABASE_URL!,{max:1});try{
const data={requestKey:randomUUID(),name:"Client de recette",phone:"+243999000001",service:"cargo",origin:"Origine test",destination:"Destination test",weight:"35",description:"Marchandise de test",consent:"yes"};
const invalid=await publicApi.post("/api/devis",{headers,data:{...data,weight:"29"}});expect(invalid.status()).toBe(400);
const first=await publicApi.post("/api/devis",{headers,data});expect(first.status(),await first.text()).toBe(201);const ref=(await first.json()).reference;expect(ref).toMatch(/^AB-/);
const retry=await publicApi.post("/api/devis",{headers,data});expect(retry.status()).toBe(200);expect((await retry.json()).reference).toBe(ref);
expect((await publicApi.post("/api/devis",{headers,data:{...data,description:"Modifiée"}})).status()).toBe(409);
expect((await publicApi.get("/api/admin/export")).status()).toBe(401);
const credentials={email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD};
expect((await admin.post("/api/admin/login",{headers,data:credentials})).status()).toBe(401);
const code=otpCode(process.env.ADMIN_TOTP_SECRET!,Math.floor(Date.now()/30000));
expect((await admin.post("/api/admin/login",{headers,data:{...credentials,otp:code}})).status()).toBe(200);
expect((await publicApi.post("/api/admin/login",{headers,data:{...credentials,otp:code}})).status()).toBe(401);
const email="agent-"+randomUUID()+"@example.test";const password="agent-test-password-123";
expect((await admin.patch("/api/admin",{headers,data:{kind:"createAgent",email,password}})).status()).toBe(200);
const [user]=await db`select id from users where email=${email}`;const [quote]=await db`select id,data,privacy_notice_version,jsonb_typeof(data) as kind from quotes where reference=${ref}`;expect(quote.kind).toBe("object");expect(quote.privacy_notice_version).toBe("2026-12-03");expect(quote.data).toMatchObject({name:data.name,weight:35});
expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(200);
expect((await agent.get("/api/admin/export")).status()).toBe(403);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).ok()).toBeFalsy();
expect((await admin.patch("/api/admin",{headers,data:{kind:"assign",id:quote.id,agent:user.id}})).status()).toBe(200);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"en cours"}})).status()).toBe(200);
const searched=await admin.get("/api/admin/export?q="+encodeURIComponent(ref));expect(await searched.text()).toContain(ref);const unmatched=await admin.get("/api/admin/export?q=aucune-reference-de-recette");expect(await unmatched.text()).not.toContain(ref);const csv=await admin.get("/api/admin/export");expect(csv.status()).toBe(200);expect(await csv.text()).toContain("Client de recette");const edit=await admin.patch("/api/admin",{headers,data:{kind:"service",id:"express",name:"Fret aérien express",description:"Pour vos envois prioritaires.",delay:"5 à 7 jours",price:26}});expect(edit.status()).toBe(200);const [service]=await db`select data,jsonb_typeof(data) as kind from services where id='express'`;expect(service.kind).toBe("object");expect(service.data).toMatchObject({price:26,unit:"kg"});
const entryForm={kind:"member",name:"Membre de recette",subtitle:"Logistique",position:"1",published:"on",authorized:"on"};
expect((await agent.post("/api/admin/annuaire",{headers:{origin},multipart:entryForm})).status()).toBe(403);
const picture=await sharp({create:{width:16,height:16,channels:3,background:"#ffffff"}}).png().toBuffer();
const member=await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{...entryForm,image:{name:"test.png",mimeType:"image/png",buffer:picture}}});expect(member.status(),await member.text()).toBe(200);const memberId=(await member.json()).id;
expect(await (await publicApi.get("/a-propos")).text()).toContain("Membre de recette");
const ctx=await browser.newContext({storageState:await admin.storageState(),viewport:{width:393,height:852}});try{const page=await ctx.newPage();await page.goto(origin+"/admin");await expect(page.getByRole("heading",{name:"Tableau de bord",exact:true})).toBeVisible();await expect(page.locator(".admin-metrics .admin-metric")).toHaveCount(4);await expect(page.locator(".admin-activity-day")).toHaveCount(7);await page.goto(origin+"/admin/demandes?q="+encodeURIComponent(ref));await expect(page.locator(".admin-request-record")).toHaveCount(1);await page.goto(origin+"/admin/prestations");await expect(page.locator(".admin-service-edit")).toHaveCount(10);await page.goto(origin+"/admin/agents");await expect(page.getByText(email,{exact:true})).toBeVisible();await page.goto(origin+"/admin");await expect(page.getByRole("button",{name:"Menu administratif"})).toBeVisible();await page.getByRole("button",{name:"Menu administratif"}).click();const drawer=page.locator("#admin-drawer");await expect(drawer).toBeVisible();await drawer.getByRole("link",{name:"Partenaires",exact:true}).click();await expect(page).toHaveURL(/admin\/annuaire#partenaires$/);await expect(drawer).toBeHidden();await page.locator("#partenaires").getByText("Ajouter un partenaire",{exact:true}).click();await expect(page.getByLabel("Date de début du partenariat")).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/admin-annuaire-mobile.png",fullPage:true});await page.setViewportSize({width:1440,height:900});await expect(page.locator(".admin-workspace-sidebar")).toBeVisible();await page.screenshot({path:"test-results/admin-annuaire-desktop.png",fullPage:true});}finally{await ctx.close();}const publicImage=await publicApi.get("/api/annuaire/image/"+memberId);expect(publicImage.status()).toBe(200);expect(publicImage.headers()["content-type"]).toContain("image/webp");expect((await sharp(await publicImage.body()).metadata()).format).toBe("webp");
expect((await publicApi.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(404);
expect((await admin.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(200);
expect((await admin.post("/api/admin/annuaire",{headers:{origin},multipart:{id:memberId,kind:"member",name:"Membre de recette",subtitle:"Logistique",position:"1"}})).status()).toBe(200);
expect((await publicApi.get("/api/annuaire/image/"+memberId)).status()).toBe(404);expect((await admin.get("/api/admin/annuaire/image/"+memberId)).status()).toBe(200);
const application={requestKey:randomUUID(),organization:"Partenaire de recette",contactName:"Contact privé de recette",email:"partenaire@example.test",phone:"+243999000009",sector:"Logistique",message:"Proposition de collaboration pour la recette.",consent:"yes"};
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
const nextPassword="agent-new-password-456";expect((await agent.post("/api/admin/password",{headers,data:{oldPassword:"incorrect",newPassword:nextPassword}})).status()).toBe(400);expect((await agent.post("/api/admin/password",{headers,data:{oldPassword:password,newPassword:nextPassword}})).status()).toBe(200);expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"clôturée"}})).status()).toBe(401);expect((await agent.post("/api/admin/login",{headers,data:{email,password}})).status()).toBe(401);expect((await agent.post("/api/admin/login",{headers,data:{email,password:nextPassword}})).status()).toBe(200);
expect((await admin.patch("/api/admin",{headers,data:{kind:"agentActive",id:user.id,active:false}})).status()).toBe(200);
expect((await agent.patch("/api/admin",{headers,data:{kind:"quote",id:quote.id,status:"clôturée"}})).status()).toBe(401);
expect((await admin.delete("/api/admin",{headers})).status()).toBe(200);expect((await admin.get("/api/admin/export")).status()).toBe(401);
}finally{await db.end();await publicApi.dispose();await admin.dispose();await agent.dispose();}});

test("Une demande saisie sur mobile est enregistrée sans publication automatique",async({page})=>{
const d=postgres(process.env.DATABASE_URL!,{max:1});
const email="recette-"+randomUUID()+"@example.test";
const organization="Organisation de recette "+randomUUID().slice(0,8);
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
