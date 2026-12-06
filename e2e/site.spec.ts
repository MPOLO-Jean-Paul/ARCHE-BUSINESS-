import {test,expect} from "@playwright/test";
test.beforeEach(async({context})=>{await context.addCookies([{name:"arche_privacy",value:"v1.preferences",url:"http://localhost:3000"}]);});
const pages=["/","/services","/tarifs","/devis","/contact","/a-propos","/partenariat","/services/express","/services/maritime","/actualites","/confidentialite","/cookies","/donnees","/securite"];
for(const width of [320,360,393,412,768,1024,1440])test("Navigation responsive "+width,async({page})=>{await page.setViewportSize({width,height:900});for(const route of pages){const response=await page.goto(route);expect(response?.status()).toBe(200);await expect(page.locator("h1")).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();}await page.goto("/");if(width<=960){await page.getByRole("button",{name:"Menu",exact:true}).click();await expect(page.getByRole("navigation",{name:"Navigation principale"}).getByRole("link",{name:"Tarifs"})).toBeVisible();}await page.screenshot({path:"test-results/accueil-"+width+".png",fullPage:true});});
test("Les trois contacts",async({page})=>{await page.goto("/contact");for(const n of ["243899930304","243905757210","243977152825"]){await expect(page.locator('main a[href="https://wa.me/'+n+'"]')).toHaveCount(1);await expect(page.locator('main a[href="tel:+'+n+'"]')).toHaveCount(1);}});
test("Calculateur cargo et tarifs",async({page})=>{await page.goto("/tarifs");await expect(page.locator("table")).toContainText("26");await page.locator(".estimator").getByRole("button",{name:"Service",exact:true}).click();await page.getByRole("option",{name:/^Cargo/}).click();await page.getByLabel("Poids facturable (kg)").fill("29");await expect(page.locator(".estimate")).toContainText("Minimum 30 kg");await page.getByLabel("Poids facturable (kg)").fill("35");await expect(page.locator(".estimate")).toContainText("525");});

test("Référencement et navigation des prestations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".journey-step")).toHaveCount(4);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^http:\/\/localhost:3000\/?$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/services/express");
  await expect(page).toHaveTitle(/Fret aérien express/);
  const [robots, sitemap] = await Promise.all([page.request.get("/robots.txt"), page.request.get("/sitemap.xml")]);
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toMatch(/^Disallow: \/\s*$/m);
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).not.toContain("/services/express");
});
test("Santé du serveur",async({request})=>{const response=await request.get("/api/health");expect(response.status()).toBe(200);expect(await response.json()).toMatchObject({status:"ok",application:"arche-business"});});
test("Catalogue interactif, thème et navigation mobile",async({page})=>{await page.setViewportSize({width:375,height:812});await page.goto("/services");await expect(page.locator(".service-card")).toHaveCount(10);await page.getByRole("button",{name:"Maritime",exact:true}).click();await expect(page.locator(".service-card")).toHaveCount(1);await page.getByRole("button",{name:"Toutes",exact:true}).click();await page.getByRole("textbox",{name:"Rechercher une prestation"}).fill("electronique");await expect(page.locator(".service-card")).toHaveCount(2);await page.getByRole("button",{name:"Effacer la recherche"}).click();await expect(page.locator(".service-card")).toHaveCount(10);await page.getByRole("button",{name:"Menu",exact:true}).click();await expect(page.getByRole("navigation",{name:"Navigation principale"})).toBeVisible();await page.keyboard.press("Escape");await expect(page.getByRole("button",{name:"Menu",exact:true})).toHaveAttribute("aria-expanded","false");await page.getByRole("button",{name:"Thème sombre"}).click();await expect(page.locator("html")).toHaveAttribute("data-theme","dark");await page.reload();await expect(page.locator("html")).toHaveAttribute("data-theme","dark");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/services-mobile-dark.png",fullPage:true});});
test("Identité transparente, bleu cobalt et icônes JP Services", async ({ page, request }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/");
  const lightLogo = page.locator(".brand .logo-light");
  const darkLogo = page.locator(".brand .logo-dark");
  await expect(lightLogo).toBeVisible();
  await expect(lightLogo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  for (const logo of [lightLogo, darkLogo]) {
    const response = await request.get((await logo.getAttribute("src"))!);
    expect(response.ok()).toBeTruthy();
    const artwork = await response.text();
    expect(artwork).toContain('fill="#2F5BFF"');
    expect(artwork).toContain('fill="#ee841e"');
  }
  expect(await page.locator("html").evaluate(element => getComputedStyle(element).getPropertyValue("--brand-blue").trim())).toBe("#2f5bff");
  if (await page.locator(".customer-visual").count()) {
    await expect(page.locator(".customer-visual img")).toBeVisible();
    await expect(page.locator(".illustrated-service")).toHaveCount(4);
  } else {
    await expect(page.locator(".hero-brief .brief-link")).toHaveCount(3);
  }
  await expect(page.locator(".support-strip .avatar-group img")).toHaveCount(3);
  await expect(page.locator(".heroactions .primary svg.lucide-arrow-up-right")).toHaveCSS("stroke-width", "1.9px");
  await expect(page.locator(".trust svg.lucide-check")).toHaveCount(3);

  const theme = page.getByRole("button", { name: "Thème sombre" });
  await expect(theme.locator("svg.lucide-contrast")).toHaveCSS("width", "21px");
  await theme.click();
  await expect(darkLogo).toBeVisible();
  await expect(lightLogo).toBeHidden();
  await expect(page.getByRole("button", { name: "Thème clair" }).locator("svg.lucide-contrast")).toBeVisible();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const drawer = page.locator("#arche-mobile-drawer");
  const service = drawer.getByRole("link", { name: "Services", exact: true });
  await expect(service.locator("svg.lucide-package")).toHaveCSS("stroke-width", "1.9px");
  await expect(service.locator("svg.lucide-arrow-right")).toHaveCSS("width", "18px");
  await drawer.screenshot({ path: "test-results/icones-jp-menu-sombre.png", animations: "disabled" });
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Thème clair" }).click();
  await expect(page.locator(".heroactions .secondary svg.lucide-arrow-right")).toBeVisible();
  await expect(page.locator(".heroactions .primary")).toHaveCSS("background-color", "rgb(47, 91, 255)");
  await page.screenshot({ path: "test-results/icones-jp-cobalt-bureau.png", animations: "disabled" });
  const footerLink = page.locator(".footer-navigation-link").first();
  await footerLink.hover();
  await expect(footerLink.locator("svg.lucide-arrow-up-right")).toHaveCSS("opacity", "1");
});
test("Logo réellement transparent, pied de page et WhatsApp",async({page})=>{await page.setViewportSize({width:375,height:812});await page.goto("/");await page.getByRole("button",{name:"Thème sombre"}).click();for(const selector of [".brand .logo-dark",".footer-identity img:visible"]){const img=page.locator(selector);await expect(img).toBeVisible();expect(await img.evaluate(async(e:HTMLImageElement)=>{await e.decode();const c=document.createElement("canvas");c.width=204;c.height=114;const ctx=c.getContext("2d")!;ctx.drawImage(e,0,0,204,114);return getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)"&&ctx.getImageData(0,0,1,1).data[3]===0;})).toBeTruthy();}await expect(page.locator(".footer-phone [data-icon=whatsapp]")).toHaveCount(3);await page.locator(".site-footer").screenshot({path:"test-results/footer-mobile-dark.png"});await page.goto("/services/express");await page.getByRole("link",{name:"Estimer le coût"}).click();await expect(page.locator(".estimator .choice-trigger")).toHaveAttribute("data-value","express");await page.goto("/services/cargo");await page.locator("main").getByRole("link",{name:"Demander un devis",exact:true}).and(page.locator('a[href="/devis?service=cargo"]')).click();await expect(page).toHaveURL(/service=cargo/);await expect(page.locator("main input[name=service]")).toHaveValue("cargo");});
test("Consentement, refus, retrait et protection",async({page,context})=>{await context.clearCookies();await page.goto("/");await expect(page.getByRole("heading",{name:"Votre confidentialité"})).toBeVisible();await page.getByRole("button",{name:"Refuser les facultatifs",exact:true}).click();expect((await context.cookies()).find(x=>x.name==="arche_privacy")?.value).toBe("v1.necessary");await page.getByRole("button",{name:"Thème sombre"}).click();expect(await page.evaluate(()=>localStorage.getItem("arche-theme"))).toBeNull();await page.getByRole("button",{name:"Préférences de cookies",exact:true}).click();await expect(page.getByRole("dialog")).toBeVisible();await page.getByRole("dialog").getByRole("checkbox").check();await page.getByRole("button",{name:"Enregistrer mes choix"}).click();expect((await context.cookies()).find(x=>x.name==="arche_privacy")?.value).toBe("v1.preferences");expect(await page.evaluate(()=>localStorage.getItem("arche-theme"))).toBe("dark");await page.getByRole("button",{name:"Préférences de cookies",exact:true}).click();await page.getByRole("dialog").getByRole("button",{name:"Refuser les facultatifs"}).click();expect(await page.evaluate(()=>localStorage.getItem("arche-theme"))).toBeNull();await page.reload();await expect(page.locator(".privacy-banner")).toHaveCount(0);const response=await page.request.get("/api/admin/export");expect(response.headers()["cache-control"]).toContain("no-store");expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");});
test("Guide commercial et FAQ",async({page})=>{await page.goto("/");await expect(page.locator(".guide-item")).toHaveCount(4);await page.locator(".faq-list summary").first().click();await expect(page.locator(".faq-list details").first()).toHaveAttribute("open","");});
test("Comparaison aérienne et continuité du calculateur",async({page})=>{await page.goto("/");await expect(page.locator(".comparison-option")).toHaveCount(2);await page.locator(".comparison-option").last().getByRole("link",{name:"Estimer le coût"}).click();await expect(page.locator(".estimator .choice-trigger")).toHaveAttribute("data-value","standard");await page.getByRole("link",{name:"Demander un devis pour ce service"}).click();await expect(page.locator("main input[name=service]")).toHaveValue("standard");});
test("Navigation accessible et mouvement réduit",async({page})=>{await page.emulateMedia({reducedMotion:"reduce"});await page.setViewportSize({width:320,height:800});await page.goto("/");expect(await page.locator(".hero-brief,.customer-visual").evaluate(e=>getComputedStyle(e).animationName)).toBe("none");await page.goto("/page-inexistante-arche");await expect(page.getByRole("heading",{name:"Cette page n’est plus disponible."})).toBeVisible();await page.getByRole("link",{name:"Voir les prestations",exact:true}).click();await expect(page).toHaveURL(/services$/);});
test("Pictogrammes de remplacement et absence de visuels IA",async({page})=>{await page.goto("/");await expect(page.locator(".hero-brief")).toBeVisible();await expect(page.locator(".illustrated-service .service-cover-icon")).toHaveCount(4);await page.goto("/services");await expect(page.locator(".arche-service-visual > svg")).toHaveCount(10);await page.goto("/services/express");await expect(page.locator(".detail-photo img")).toHaveCount(0);});
test("Cartes de prestations lisibles et homogènes",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await expect(page.locator(".hero-brief")).toBeVisible();
 await expect(page.locator(".illustrated-service")).toHaveCount(4);
 for(const width of [320,375,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
   const cards=await page.locator(".illustrated-service").evaluateAll(es=>es.map(e=>({top:Math.round(e.getBoundingClientRect().top),height:e.getBoundingClientRect().height})));
   for(const a of cards)for(const b of cards)if(Math.abs(a.top-b.top)<=1)expect(Math.abs(a.height-b.height)).toBeLessThanOrEqual(2);
   await page.locator(".hero-brief").scrollIntoViewIfNeeded();
   await page.screenshot({path:"test-results/cadres-"+width+".png",fullPage:true});
 }
 await page.locator(".illustrated-service").first().getByRole("link",{name:"Demander un devis : Fret aérien"}).click();
 await expect(page).toHaveURL(/service=express/);
});

test("Contraste renforcé, netteté et cibles tactiles",async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto("/");
 const ratio=async()=>page.evaluate(()=>{
  const canvas=document.createElement("canvas");canvas.width=1;canvas.height=1;const ctx=canvas.getContext("2d")!;const rgb=(color:string)=>{if(!color.trim()||!CSS.supports("color",color.trim()))throw Error("Couleur CSS invalide : "+color);ctx.clearRect(0,0,1,1);ctx.fillStyle=color.trim();ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3)).map(v=>v/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));};
  const lum=(hex:string)=>{const [r,g,b]=rgb(hex);return .2126*r+.7152*g+.0722*b;};
  const css=getComputedStyle(document.documentElement);
  const pairs=[["--ink","--canvas"],["--copy","--panel"],["--muted","--panel"],["--primary","--soft"],["--on-action","--action"],["--on-tonal","--tonal"],["--focus","--canvas"]];
  return pairs.map(([a,b])=>{const x=lum(css.getPropertyValue(a)),y=lum(css.getPropertyValue(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);});
 });
 for(const v of (await ratio()).slice(0,6))expect(v).toBeGreaterThanOrEqual(4.5);
 expect((await ratio())[6]).toBeGreaterThanOrEqual(3);
 for(const name of ["Menu","Thème sombre"])expect((await page.getByRole("button",{name,exact:true}).boundingBox())?.height).toBeGreaterThanOrEqual(44);
 await page.getByRole("button",{name:"Thème sombre"}).click();
 for(const v of (await ratio()).slice(0,6))expect(v).toBeGreaterThanOrEqual(4.5);
 expect((await ratio())[6]).toBeGreaterThanOrEqual(3);
 const cover=page.locator(".illustrated-service .service-photo").first();await expect(cover).toBeVisible();const photo=cover.locator("img");if(await photo.count()){expect(await photo.evaluate(async(el:HTMLImageElement)=>{await el.decode();return el.naturalWidth>0&&getComputedStyle(el).filter==="none";})).toBeTruthy();}else await expect(cover.locator(".service-cover-icon")).toBeVisible();
 await page.screenshot({path:"test-results/experience-mobile-dark.png",fullPage:true});
 await page.setViewportSize({width:1440,height:900});
 await page.screenshot({path:"test-results/experience-desktop-dark.png",fullPage:true});
 await page.emulateMedia({reducedMotion:"reduce"});
 expect(await page.locator(".arche-page-enter").evaluate(e=>getComputedStyle(e).animationName)).toBe("none");
});

test("Retour en haut et animations accessibles",async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 const back=page.getByRole("button",{name:"Retour en haut",exact:true});await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));await expect(back).toBeVisible();
 expect(await page.evaluate(()=>window.scrollY)).toBeGreaterThan(100);
 await back.click();await expect.poll(()=>page.evaluate(()=>Math.round(window.scrollY))).toBeLessThanOrEqual(1);
 await expect(page.locator("#site-top")).toBeFocused();
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.goto("/");await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));await page.getByRole("button",{name:"Retour en haut",exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>Math.round(window.scrollY)),{timeout:6000}).toBeLessThanOrEqual(1);
});

test("Carrousel JP Services adapté, recherche et bouton flottant",async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto("/");
 await expect(page.getByRole("button",{name:"Retour en haut",exact:true})).toHaveCount(0);
 const track=page.locator(".illustrated-services");
 await track.scrollIntoViewIfNeeded();
 await expect(page.locator(".arche-autoscroll-controls")).toBeVisible();
 await page.getByRole("button",{name:"Mettre le défilement en pause"}).click();
 await page.getByRole("button",{name:"Afficher la carte 3 sur 4"}).click();
 await expect.poll(()=>track.evaluate(e=>e.scrollLeft)).toBeGreaterThan(100);
 await expect(page.getByRole("button",{name:"Afficher la carte 3 sur 4"})).toHaveAttribute("aria-current","true");
 await page.getByRole("button",{name:"Rechercher sur le site"}).click();
 await page.getByRole("searchbox",{name:"Rechercher un service ou une page"}).fill("maritime");
 await expect(page.getByRole("dialog").getByRole("link",{name:/Fret maritime/})).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(page.locator(".arche-search-dialog")).not.toHaveAttribute("open","");
 await expect(page.locator(".arche-search-dialog")).toBeHidden();
 await page.setViewportSize({width:1440,height:900});
 await expect(page.locator(".arche-autoscroll-controls")).toBeHidden();
});

test("Localisation exacte et carte facultative",async({page})=>{
 const googleRequests:string[]=[];await page.route("https://www.google.com/maps**",async route=>{googleRequests.push(route.request().url());await route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><html><body>Carte de test</body></html>"});});
 await page.goto("/contact");await expect(page.locator("#localisation")).toBeVisible();await expect(page.locator("#localisation iframe")).toHaveCount(0);
 expect(googleRequests).toHaveLength(0);
 await expect(page.getByRole("link",{name:"Obtenir un itinéraire"})).toHaveAttribute("href",/destination=-11\.605225%2C27\.474081/);
 await page.getByRole("button",{name:"Afficher la carte"}).click();
 await expect(page.locator("#localisation iframe")).toHaveAttribute("src",/q=-11\.605225%2C27\.474081/);
 await expect.poll(()=>googleRequests.length).toBeGreaterThan(0);
 await expect(page.frameLocator("#localisation iframe").getByText("Carte de test")).toBeVisible();
 await page.getByRole("button",{name:"Masquer la carte"}).click();await expect(page.locator("#localisation iframe")).toHaveCount(0);
 const contact=await page.request.get("/contact");expect(contact.headers()["content-security-policy"]).toContain("frame-src https://www.google.com/maps");
 const home=await page.request.get("/");expect(home.headers()["content-security-policy"]).toContain("frame-src https://www.google.com/maps");
 expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
 const admin=await page.request.get("/admin");expect(admin.headers()["content-security-policy"]).toContain("frame-src 'none'");
 await page.goto("/");await page.getByRole("link",{name:"Nous localiser"}).click();await expect(page).toHaveURL(/contact#localisation/);
 const prior=googleRequests.length;await expect(page.locator("#localisation iframe")).toHaveCount(0);expect(googleRequests).toHaveLength(prior);
 await page.getByRole("button",{name:"Afficher la carte"}).click();await expect(page.frameLocator("#localisation iframe").getByText("Carte de test")).toBeVisible();await expect.poll(()=>googleRequests.length).toBeGreaterThan(prior);
});

test("Présentation institutionnelle et accueil épuré",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await expect(page.locator(".customer-visual figcaption,.media-disclaimer")).toHaveCount(0);
 await page.goto("/a-propos");
 for(const name of ["Notre mission","Nos valeurs","Nos secteurs d’activité"])await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
 await expect(page.locator(".about-value")).toHaveCount(5);
 await expect(page.locator(".about-sector")).toHaveCount(6);
 await expect(page.locator(".about-image-credit")).toHaveCount(0);
 for(const width of [320,375,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();}
 await page.locator(".about-sector").first().click();await expect(page).toHaveURL(/services\/express$/);
});

test("Membres et adhésion partenaires",async({page})=>{await page.goto("/");await expect(page.getByRole("heading",{name:"Nos partenaires."})).toBeVisible();await page.locator("#partenaires").getByRole("link",{name:"Devenir partenaire",exact:true}).click();await expect(page).toHaveURL(/partenariat$/);await expect(page.getByRole("heading",{name:"Devenir partenaire."})).toBeVisible();await page.goto("/a-propos");await expect(page.getByRole("heading",{name:"Membres",exact:true})).toBeVisible();});

test("Parcours partenaires et navigation mobile",async({page})=>{await page.setViewportSize({width:375,height:812});await page.goto("/");await page.getByRole("button",{name:"Menu",exact:true}).click();await page.getByRole("navigation",{name:"Navigation principale"}).getByRole("link",{name:"Devenir partenaire",exact:true}).click();await expect(page.getByRole("heading",{name:"Devenir partenaire."})).toBeVisible();await expect(page.getByLabel("Organisation ou entreprise")).toBeVisible();await page.getByRole("button",{name:"Thème sombre"}).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/partenariat-mobile-dark.png",fullPage:true});});

test("Continuité poids, quantité et dimensions",async({page})=>{await page.goto("/tarifs?service=cargo");await page.getByLabel("Poids facturable (kg)").fill("35");await page.getByRole("link",{name:"Demander un devis pour ce service"}).click();await expect(page.getByLabel("Poids (kg) *")).toHaveValue("35");await page.goto("/tarifs?service=maritime");for(const [label,val] of [["Longueur (m)","2"],["Largeur (m)","1"],["Hauteur (m)","1.5"]])await page.getByLabel(label,{exact:true}).fill(val);await page.getByRole("link",{name:"Demander un devis pour ce service"}).click();await expect(page.getByLabel("Longueur (m) *")).toHaveValue("2");await expect(page.getByLabel("Hauteur (m) *")).toHaveValue("1.5");});
test("Recherche globale actualisée",async({page})=>{await page.route("**/api/services",route=>route.fulfill({json:[{id:"express",name:"Service actualisé",description:"Fret de recette",price:26,unit:"kg",delay:"5 à 7 jours"}]}));await page.goto("/");await page.getByRole("button",{name:"Rechercher sur le site"}).click();await page.getByRole("searchbox").fill("actualisé");await expect(page.getByRole("dialog").getByRole("link",{name:/Service actualisé/})).toBeVisible();await page.getByRole("searchbox").fill("maritime");await expect(page.getByRole("dialog").getByText("Aucun résultat.")).toBeVisible();});

test("Accueil mobile : un seul appel au devis et choix de cookies compact", async ({page,context})=>{
 await context.clearCookies();await page.setViewportSize({width:390,height:850});await page.goto("/");
 await expect(page.locator(".navquote-home")).toBeHidden();
 await expect(page.locator(".heroactions").getByRole("link",{name:"Demander un devis",exact:true})).toBeVisible();
 await expect(page.locator(".privacy-banner")).toBeVisible();
 expect((await page.locator(".privacy-banner").boundingBox())?.height).toBeLessThan(150);
 await page.getByRole("button",{name:"Choisir",exact:true}).click();
 await expect(page.getByRole("dialog",{name:"Préférences de cookies"})).toBeVisible();
});

test("Le tarif électronique sans unité n’est pas présenté comme un prix confirmé",async({page})=>{
 await page.goto("/tarifs");
 const row=page.getByRole("row",{name:/^Électronique 10 à 15 jours/});
 await expect(row.getByText("Sur devis",{exact:true})).toBeVisible();
 await expect(row.getByRole("link",{name:"Estimer"})).toHaveCount(0);
 await page.goto("/services/electronique");await expect(page.getByRole("heading",{name:"Sur devis",exact:true})).toBeVisible();
});

test("Grammaire JP Services : en-têtes communs, fil d’Ariane et thèmes",async({page})=>{await page.setViewportSize({width:375,height:812});for(const route of ["/services","/tarifs","/devis","/contact","/a-propos","/partenariat","/services/express","/confidentialite","/cookies","/donnees","/securite"]){await page.goto(route);await expect(page.locator(".arche-page-heading h1")).toHaveCount(1);await expect(page.locator("main h1")).toHaveCount(1);await expect(page.getByRole("navigation",{name:"Fil d’Ariane"}).getByRole("link",{name:"Accueil",exact:true})).toHaveAttribute("href","/");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();}await page.goto("/services");await expect(page.locator(".arche-service-band")).toBeVisible();await page.getByRole("button",{name:"Thème sombre"}).click();await page.screenshot({path:"test-results/jp-design-services-dark-mobile.png",fullPage:true});await page.setViewportSize({width:1440,height:900});await page.goto("/a-propos");await page.screenshot({path:"test-results/jp-design-about-dark-desktop.png",fullPage:true});});

test("Assistance de saisie et sommaires de JP Services",async({page})=>{
 await page.goto("/devis");const field=page.locator('input[name="name"]');await page.getByRole("button",{name:"Envoyer ma demande"}).click();
 await expect(field).toHaveAttribute("aria-invalid","true");await expect(field.locator("..").locator("..").locator(".arche-field-error")).toHaveText("Ce champ est obligatoire.");await field.fill("Client de recette");await expect(field).not.toHaveAttribute("aria-invalid","true");
 await page.goto("/confidentialite");const toc=page.getByRole("navigation",{name:"Sommaire",exact:true});await expect(toc.getByRole("link")).toHaveCount(7);await toc.getByRole("link",{name:"Cookies",exact:true}).click();await expect(page).toHaveURL(/#section-6$/);await expect(page.locator("#section-6")).toBeVisible();
 await page.goto("/");
 const search = page.getByRole("button", { name: "Rechercher sur le site" });
 const dialog = page.getByRole("dialog", { name: "Rechercher" });
 await search.click();
 await expect(dialog).toBeVisible();
 await dialog.getByRole("button", { name: "Fermer la recherche" }).click();
 await expect(dialog).toBeHidden();
 await expect(search).toBeFocused();
 await page.keyboard.press("/");
 await expect(dialog).toBeVisible();
 const searchbox = dialog.getByRole("searchbox");
 await searchbox.fill("maritime");
 const result = dialog.getByRole("link", { name: /Fret maritime/ });
 await expect(result).toBeVisible();
 await searchbox.press("ArrowDown");
 await expect(result).toBeFocused();
 await page.keyboard.press("Escape");
 await expect(dialog).toBeHidden();
});

test("Tiroir latéral JP Services et tri du catalogue",async({page})=>{await page.setViewportSize({width:375,height:812});await page.goto("/");const menu=page.getByRole("button",{name:"Menu",exact:true});await menu.click();const drawer=page.locator("#arche-mobile-drawer");await expect(drawer).toBeVisible();await expect(drawer.getByRole("navigation",{name:"Navigation principale"})).toBeVisible();expect((await drawer.boundingBox())?.x).toBeLessThan(1);await page.keyboard.press("Escape");await expect(drawer).toBeHidden();await expect(menu).toBeFocused();await menu.click();await drawer.getByRole("link",{name:"Services",exact:true}).click();await expect(page).toHaveURL(/services$/);await expect(drawer).toBeHidden();await page.getByRole("button",{name:"Trier les prestations",exact:true}).click();await page.getByRole("option",{name:"Nom : A à Z",exact:true}).click();const names=await page.locator(".service-title").allTextContents();expect(names).toEqual([...names].sort((a,b)=>a.localeCompare(b,"fr")));await page.getByRole("textbox",{name:"Rechercher une prestation"}).fill("aérien express");await expect(page.locator(".service-card")).toHaveCount(1);await menu.click();await page.setViewportSize({width:1440,height:900});await expect(drawer).toBeHidden();});

test("Android : marque unique, navigation sans chevauchement et tarifs lisibles",async({page})=>{for(const width of [320,360,393,412]){await page.setViewportSize({width,height:800});await page.goto("/");await page.getByRole("button",{name:"Menu",exact:true}).click();const drawer=page.locator("#arche-mobile-drawer");await expect(drawer.locator(".brand-mark .logo-light")).toBeVisible();await expect(drawer.locator(".brand-mark .logo-dark")).toBeHidden();expect(await drawer.locator(".arche-drawer-head").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/android-menu-"+width+".png"});await page.keyboard.press("Escape");await page.getByRole("button",{name:"Thème sombre"}).click();await page.getByRole("button",{name:"Menu",exact:true}).click();await expect(drawer.locator(".brand-mark .logo-light")).toBeHidden();await expect(drawer.locator(".brand-mark .logo-dark")).toBeVisible();await page.keyboard.press("Escape");await page.getByRole("button",{name:"Thème clair"}).click();await page.goto("/tarifs");await expect(page.locator(".pricing-list tbody tr")).toHaveCount(10);expect(await page.locator(".pricing-list tbody").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/android-tarifs-"+width+".png",fullPage:true});}await page.goto("/admin/initialisation");await expect(page.getByRole("heading",{name:"Configuration initiale."})).toBeVisible();});

test("Référence JP : rangées éditoriales et index des prestations",async({page})=>{await page.setViewportSize({width:393,height:852});await page.goto("/services");await expect(page.locator(".arche-service-row")).toHaveCount(10);await expect(page.locator(".arche-service-index a")).toHaveCount(10);const first=page.locator(".arche-service-row").first();await expect(first.locator(".arche-service-number")).toHaveText("01 / 10");await expect(first.getByRole("link",{name:"Demander un devis",exact:true})).toHaveAttribute("href","/devis?service=express");expect(await page.locator(".arche-services-hero h1").evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThan(30);await page.locator(".arche-service-index a").first().click();await expect(page).toHaveURL(/#prestation-express$/);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/jp-reference-services-mobile.png",fullPage:true});await page.setViewportSize({width:1440,height:900});expect(await page.locator(".arche-service-row").nth(1).locator(".arche-service-visual").evaluate(e=>getComputedStyle(e).order)).toBe("2");});

test("Référence internationale : bannière, opérations et responsive",async({page})=>{for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:900});await page.goto("/");const hero=page.locator(".global-freight-hero");await expect(hero.getByRole("heading",{level:1})).toHaveText("Le transport international, à votre portée.");const dock=page.getByRole("navigation",{name:"Accès rapides aux opérations"});await expect(dock.getByRole("link")).toHaveCount(4);await expect(dock.getByRole("link",{name:/Prix et estimation/})).toHaveAttribute("href","/tarifs");const layout=await hero.locator(".hero-layout").evaluate(e=>getComputedStyle(e).display);expect(layout).toBe(width>960?"grid":"flex");expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.screenshot({path:"test-results/international-accueil-"+width+".png",fullPage:true});}await page.getByRole("navigation",{name:"Accès rapides aux opérations"}).getByRole("link",{name:/Prix et estimation/}).click();await expect(page).toHaveURL(/tarifs$/);});

test("Visuels sans étiquette superposée",async({page})=>{for(const route of ["/","/services","/services/express"]){await page.goto(route);await expect(page.locator(".arche-visual-credit")).toHaveCount(0);await expect(page.getByText("Illustration IA",{exact:true})).toHaveCount(0);}await page.goto("/");await expect(page.locator(".hero-brief")).toBeVisible();await expect(page.locator(".illustrated-service img")).toHaveCount(0);});

test("Sélecteur Android personnalisé et clavier",async({page})=>{
 await page.setViewportSize({width:393,height:852});await page.goto("/tarifs?service=standard");
 const trigger=page.locator(".estimator").getByRole("button",{name:"Service",exact:true});await trigger.click();const modal=page.getByRole("dialog",{name:"Choisir un service"});await expect(modal).toBeVisible();
 await expect(modal.getByRole("option")).toHaveCount(10);await expect(modal.getByRole("option",{name:/Fret aérien standard/})).toHaveAttribute("aria-selected","true");
 await modal.getByRole("searchbox").fill("electronique");await expect(modal.getByRole("option")).toHaveCount(2);await modal.getByRole("searchbox").fill("cargo");await modal.getByRole("option",{name:/Cargo/}).click();
 await expect(trigger).toHaveAttribute("data-value","cargo");await expect(modal).toBeHidden();await expect(trigger).toBeFocused();await page.getByLabel("Poids facturable (kg)").fill("35");await expect(page.locator(".estimate")).toContainText("525");
 await trigger.click();await page.screenshot({path:"test-results/selecteur-android.png"});await page.keyboard.press("Escape");await expect(modal).toBeHidden();
 await page.goto("/devis?service=standard");await expect(page.locator("input[name=service]")).toHaveValue("standard");await page.getByRole("button",{name:"Service *",exact:true}).click();await page.getByRole("option",{name:/Fret maritime/}).click();await expect(page.locator("input[name=service]")).toHaveValue("maritime");await expect(page.getByLabel("Longueur (m) *")).toBeVisible();
});

test("Accueil Android : titre sur deux lignes complètes",async({page})=>{for(const width of [320,360,375,393,412,480,640]){await page.setViewportSize({width,height:852});await page.goto("/");const title=page.locator("#freight-hero-title");await expect(title).toHaveText("Le transport international, à votre portée.");await page.evaluate(()=>document.fonts.ready);await expect(title).toBeVisible();await expect.poll(()=>title.evaluate(el=>{const style=getComputedStyle(el);const lines=[...el.querySelectorAll(".freight-title-line")].map(s=>Math.round(s.getBoundingClientRect().height/parseFloat(getComputedStyle(s).lineHeight)));return {lines,two:Math.abs(el.getBoundingClientRect().height/parseFloat(style.lineHeight)-2)<.1,fits:el.scrollWidth<=el.clientWidth+1};})).toEqual({lines:[1,1],two:true,fits:true});if(width===393)await page.screenshot({path:"test-results/accueil-titre-deux-lignes.png"});}});

test("Typographie et actions selon JP Services",async({page})=>{await page.setViewportSize({width:393,height:852});await page.goto("/");await page.evaluate(()=>document.fonts.ready);const hero=page.locator(".global-freight-hero");const title=hero.locator("h1");expect(await title.evaluate(el=>getComputedStyle(el).fontFamily.toLowerCase())).toContain("geist");const weight=await title.evaluate(el=>Number(getComputedStyle(el).fontWeight));expect(weight).toBeGreaterThanOrEqual(650);expect(weight).toBeLessThanOrEqual(680);expect(await hero.locator(".heroactions .primary").evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(40);await expect(hero.locator(".hero-brief")).toBeVisible();await page.screenshot({path:"test-results/jp-typographie-mobile.png",fullPage:true});});

test("Tiroir JP : typographie, surface sobre et thème",async({page})=>{await page.setViewportSize({width:393,height:852});await page.goto("/");const trigger=page.getByRole("button",{name:"Menu",exact:true});await trigger.click();const drawer=page.locator("#arche-mobile-drawer");await expect(drawer).toBeVisible();const home=drawer.getByRole("link",{name:"Accueil",exact:true});await expect(home).toHaveAttribute("aria-current","page");expect(await home.evaluate(el=>getComputedStyle(el).fontFamily.toLowerCase())).toContain("geist");expect(await home.locator(".drawer-link-icon").evaluate(el=>getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");expect(await home.evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBe(16);await expect(drawer.locator(".brand-mark img:visible")).toHaveCount(1);await expect(drawer.getByRole("link",{name:"Contacts WhatsApp"})).toBeVisible();await page.screenshot({path:"test-results/tiroir-jp-clair.png",animations:"disabled"});await drawer.getByRole("button",{name:"Fermer le menu"}).click();await expect(drawer).toBeHidden();await expect(trigger).toBeFocused();await page.getByRole("button",{name:"Thème sombre"}).click();await trigger.click();await expect(drawer.locator(".logo-dark")).toBeVisible();await page.screenshot({path:"test-results/tiroir-jp-sombre.png",animations:"disabled"});await page.keyboard.press("Escape");await expect(drawer).toBeHidden();await page.emulateMedia({reducedMotion:"reduce"});await trigger.click();await expect(drawer).toBeVisible();await page.keyboard.press("Escape");await expect(drawer).toBeHidden();});

test("Lecture et mouvement : échelle JP sur les pages internes",async({page})=>{await page.setViewportSize({width:393,height:852});for(const route of ["/services","/tarifs","/devis","/contact","/a-propos","/partenariat"]){await page.goto(route);await page.evaluate(()=>document.fonts.ready);const title=page.locator("main h1");await expect(title).toBeVisible();const style=await title.evaluate(el=>({font:getComputedStyle(el).fontFamily.toLowerCase(),size:parseFloat(getComputedStyle(el).fontSize),line:parseFloat(getComputedStyle(el).lineHeight)}));expect(style.font).toContain("geist");expect(style.size).toBeGreaterThanOrEqual(28);expect(style.line/style.size).toBeGreaterThan(1.1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();}await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");expect(await page.locator(".arche-page-enter").evaluate(el=>getComputedStyle(el).animationName)).toBe("none");});

test("Tarifs Android : montants et actions distincts, accès au calculateur",async({page})=>{for(const width of [320,360,393,412,640,1440]){await page.setViewportSize({width,height:852});await page.goto("/tarifs");await expect(page.locator(".tariff-table tbody tr")).toHaveCount(10);for (const row of await page.locator(".tariff-table tbody tr").all()) {
    await expect.poll(() => row.evaluate(element => {
      const price = element.querySelector(".tariff-value-stack strong")!.getBoundingClientRect();
      const target = element.querySelector<HTMLElement>(".tariff-calculate")!;
      const action = target.getBoundingClientRect();
      const cell = element.querySelector(".tariff-value")!.getBoundingClientRect();
      return { separate: action.top >= price.bottom - 1, fits: action.right <= cell.right + 1 && price.right <= cell.right + 1, touch: target.offsetHeight >= 44 };
    })).toEqual({ separate: true, fits: true, touch: true });
  }expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();if(width===393)await page.screenshot({path:"test-results/tarifs-mobile-clair.png",fullPage:true});}await page.setViewportSize({width:393,height:852});await page.getByRole("link",{name:"Estimer Cargo",exact:true}).click();await expect(page).toHaveURL(/service=cargo#estimation$/);await expect(page.locator(".estimator .choice-trigger")).toHaveAttribute("data-value","cargo");await page.getByLabel("Poids facturable (kg)").fill("35");await expect(page.locator(".estimate")).toContainText("525");await page.getByRole("button",{name:"Thème sombre"}).click();await page.screenshot({path:"test-results/tarifs-mobile-sombre.png",fullPage:true});await page.getByRole("link",{name:"Demander un devis pour Électronique",exact:true}).click();await expect(page).toHaveURL(/devis\?service=electronique/);});

for (const width of [320, 360, 393, 412, 768, 1024, 1440]) {
  test(`Cookies et action principale sans chevauchement à ${width} px`, async ({ page, context }) => {
    await context.clearCookies();
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const banner = page.locator(".privacy-banner");
    const action = page.locator(".heroactions").getByRole("link", { name: "Demander un devis", exact: true });
    await expect(banner).toBeVisible();
    await expect(action).toBeVisible();
    const [bannerBox, actionBox] = await Promise.all([banner.boundingBox(), action.boundingBox()]);
    expect(bannerBox!.x).toBeGreaterThanOrEqual(0);
    expect(bannerBox!.x + bannerBox!.width).toBeLessThanOrEqual(width + 1);
    expect(bannerBox!.y + bannerBox!.height).toBeLessThanOrEqual(actionBox!.y);
    await action.click({ trial: true });
    await page.getByRole("button", { name: "Refuser les facultatifs", exact: true }).click();
    await expect(banner).toHaveCount(0);
    await expect(action).toBeVisible();
  });
}

test("CSP avec nonce distinct par document et thème avant hydratation", async ({ page, request }) => {
  const first = await request.get("/");
  const second = await request.get("/");
  const policy = first.headers()["content-security-policy"];
  const script = policy.split(";").find(source => source.trim().startsWith("script-src"))!;
  const nonce = script.match(/'nonce-([^']+)'/)?.[1];
  expect(nonce).toBeTruthy();
  expect(script).not.toContain("'unsafe-inline'");
  expect(await first.text()).toContain(`nonce="${nonce}"`);
  expect(second.headers()["content-security-policy"]).not.toBe(policy);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Thème clair" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("Barème en lecture seule · références actuelles dans les vues et l’API", async ({ page, request }) => {
  const catalog = await (await request.get("/api/services")).json();
  expect(catalog).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: "express", price: 26, unit: "kg" }),
    expect.objectContaining({ id: "telephone", price: 50, unit: "piece" }),
    expect.objectContaining({ id: "electronique", price: 22, unit: null }),
  ]));
  await page.goto("/");
  await expect(page.locator(".comparison-grid")).toContainText("26 $/kg");
  await page.goto("/services/express");
  await expect(page.locator(".detail-price")).toContainText("26 $/kg");
  await page.goto("/tarifs?service=express");
  await page.getByLabel("Poids facturable (kg)").fill("2");
  await expect(page.locator(".estimate")).toContainText("52");
  await page.goto("/devis?service=electronique");
  await expect(page.locator(".selected-service")).toContainText("Sur devis");
});

test("Un calcul hors limites ne préremplit pas le devis",async({page})=>{
 await page.goto("/tarifs?service=express");
 const weight=page.getByLabel("Poids facturable (kg)");
 await weight.fill("0.009");
 await expect(page.locator(".estimate")).toHaveText("Saisissez un poids valide");
 const quote=page.getByRole("link",{name:"Demander un devis pour ce service"});
 await expect(quote).toHaveAttribute("href","/devis?service=express");
 await weight.fill("2");
 await expect(page.locator(".estimate")).toContainText("52");
 await expect(quote).toHaveAttribute("href","/devis?service=express&weight=2");
});

test("Les trois liens WhatsApp ont des noms accessibles distincts",async({page})=>{
 await page.goto("/contact");
 for(const [label,phone] of [["+243 899 930 304","243899930304"],["+243 905 757 210","243905757210"],["+243 977 152 825","243977152825"]]){
  await expect(page.getByRole("link",{name:"Écrire sur WhatsApp au "+label,exact:true})).toHaveAttribute("href","https://wa.me/"+phone);
 }
});
