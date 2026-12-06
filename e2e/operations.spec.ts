import { test, expect, origin, jsonHeaders as headers } from "./fixtures";

test("Une demande saisie sur mobile est enregistrée sans publication automatique",async({page,db})=>{
const d=db;
const email="partenaire-mobile@example.test";
const organization="Organisation mobile fictive";
try{
 await page.setViewportSize({width:390,height:850});
 await page.context().addCookies([{name:"arche_privacy",value:"v1.necessary",url:origin}]);
 await page.goto("/");
 await page.locator("#partenaires").getByRole("link",{name:"Devenir partenaire",exact:true}).click();
 for(const [label,value] of [["Organisation ou entreprise",organization],["Nom du contact","Contact de recette"],["Secteur d’activité","Logistique"],["E-mail professionnel",email],["Téléphone (facultatif)","+243999000009"],["Votre proposition","Collaboration fictive pour la recette."]])await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByRole("checkbox",{name:/J’ai lu/}).check();
 await page.getByRole("button",{name:"Envoyer ma demande"}).click();
 await expect(page.getByRole("heading",{name:"Demande reçue."})).toBeVisible();
 expect(await d`select organization,status from partner_applications where email=${email}`).toEqual([{organization,status:"pending"}]);
 await page.goto("/");await expect(page.locator("#partenaires")).not.toContainText(organization);
}finally{await d`delete from partner_applications where email=${email}`;}
});

test("Initialisation non autorisée sans configuration dédiée",async({request})=>{const r=await request.post("/api/admin/initialisation",{headers:{origin,"content-type":"application/json"},data:{}});expect(r.status()).toBe(404);const page=await request.get("/admin/initialisation");expect(await page.text()).toContain("L’initialisation est indisponible");});

test("API : origine, formats, tailles et refus d'accès",async({request})=>{for(const path of ["/api/devis","/api/partenariats","/api/admin/login"]){expect((await request.post(path,{headers:{origin:"https://example.invalid","content-type":"application/json"},data:{}})).status()).toBe(403);expect((await request.post(path,{headers:{origin,"content-type":"text/plain"},data:"{}"})).status()).toBe(415);expect((await request.post(path,{headers,data:"x".repeat(21000)})).status()).toBe(413);}expect((await request.get("/api/admin/export")).status()).toBe(401);});

test("Annuaire : pagination et recherche parcourent tous les dossiers fictifs",async({page,admin,db,signIn})=>{
 await signIn(admin,page.context());
 await db`insert into directory_entries(kind,name,position)
   select 'member','Série pagination '||lpad(i::text,2,'0'),i from generate_series(1,21) as n(i)`;
 try{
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
});
