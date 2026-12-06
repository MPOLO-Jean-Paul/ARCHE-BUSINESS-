import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { sealOtp } from "../src/lib/otp";
import { test, expect, fixtureId, jsonHeaders, origin, agentSecret } from "./fixtures";

const consent = { name: "arche_privacy", value: "v1.necessary", url: origin };

test("Seul un administrateur peut tester la messagerie", async ({ page, browser, context, db, admin, agent, signIn }) => {
  const testMail = { headers: jsonHeaders, data: { action: "test" } };
  expect((await context.request.post("/api/admin/courrier", testMail)).status()).toBe(401);

  const agentContext = await browser.newContext();
  try {
    await db`update users set otp_cipher=${sealOtp(agentSecret)} where id=${agent.id}`;
    const agentRequest = await signIn({ ...agent, secret: agentSecret }, agentContext);
    expect((await agentRequest.post("/api/admin/courrier", testMail)).status()).toBe(403);
  } finally {
    await agentContext.close();
  }

  const request = await signIn(admin, context);
  await page.goto("/admin/reponses");
  const outbox = page.getByRole("region", { name: "File d’envoi" });
  await outbox.getByRole("button", { name: "Envoyer un e-mail de test" }).click();
  await expect(outbox.getByRole("status")).toContainText("Test accepté par le prestataire.");
  expect((await request.post("/api/admin/courrier", testMail)).status()).toBe(429);
  await expect.poll(async () => (await db`select volume from audit where actor=${admin.id} and action='courrier:test'`).length).toBe(1);
});

test("Commande par e-mail et partenariat WhatsApp visibles et suivis dans l’administration", async ({ page, context, db, admin, signIn }) => {
  const email = "commande-fictive@example.test";
  const orderKey = fixtureId("commande-site-par-mail");
  const partnerName = "Organisation WhatsApp fictive";
  await context.addCookies([consent]);
  try {
    await page.goto("/devis?type=commande&service=cargo");
    await expect(page.getByRole("link", { name: /Envoyer sur le site/ })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: /Passer par WhatsApp/ })).toBeVisible();
    const order = { requestKey: orderKey, kind: "commande", name: "Commande fictive", email, service: "cargo", origin: "Ville de départ", destination: "Ville d’arrivée", weight: "35", description: "Fret fictif", consent: "yes" };
    const response = await context.request.post("/api/devis", { headers: jsonHeaders, data: order });
    expect(response.status(), await response.text()).toBe(201);
    const { reference } = await response.json();
    const [quote] = await db`select id,source from quotes where request_key=${orderKey}`;
    expect(quote.source).toBe("site");
    await expect.poll(async () => (await db`select status from mail_outbox where quote_id=${quote.id} and kind='accuse'`)[0]?.status).toBe("sent");
    const repeated = await context.request.post("/api/devis", { headers: jsonHeaders, data: order });
    expect(await repeated.json()).toEqual({ reference });
    expect(await db`select id from mail_outbox where quote_id=${quote.id} and kind='accuse'`).toHaveLength(1);

    await page.goto("/partenariat");
    await page.getByRole("link", { name: /Passer par WhatsApp/ }).click();
    const form = page.locator("main form");
    await expect(form.getByLabel("E-mail professionnel")).toHaveCount(0);
    for (const [name, value] of Object.entries({ organization: partnerName, contactName: "Prénom fictif", sector: "Logistique", phone: "+243999010101", message: "Proposition de recette faite avec des données fictives." })) {
      await form.locator(`[name=${name}]`).fill(value);
    }
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Enregistrer puis choisir WhatsApp" }).click();
    await expect(page.getByRole("heading", { name: "Demande préparée pour WhatsApp" })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /Écrire sur WhatsApp/ }).first()).toHaveAttribute("href", /AB-P-/);
    const [partner] = await db`select id,source,email,whatsapp_received_at from partner_applications where organization=${partnerName}`;
    expect(partner).toMatchObject({ source: "whatsapp", email: "", whatsapp_received_at: null });
    expect(await db`select id from mail_outbox where application_id=${partner.id} and kind='accuse'`).toHaveLength(0);
    if (process.env.MAIL_ADMIN_NOTIFY_TO) {
      const [alert] = await db`select body from mail_outbox where application_id=${partner.id} and kind='alerte'`;
      expect(alert.body).toContain("Préparée pour WhatsApp");
      expect(alert.body).not.toContain(partnerName);
    }

    const request = await signIn(admin, context);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Demandes par canal" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Adhésions WhatsApp à confirmer/ })).toContainText("1");
    await page.screenshot({ path: "test-results/communication-tableau-bord.png" });
    await page.getByRole("link", { name: /Demandes de commande/ }).click();
    const record = page.locator(".admin-request-record").filter({ hasText: reference });
    await record.locator("summary").first().click();
    await record.getByText("Répondre par e-mail", { exact: true }).click();
    await record.getByLabel("Message", { exact: true }).fill("Réponse commerciale de recette.");
    await record.getByRole("button", { name: "Envoyer la réponse" }).click();
    await expect(record.locator(".mail-reply").getByRole("status")).toContainText("Réponse ajoutée à la file");
    await expect.poll(async () => (await db`select status from mail_outbox where quote_id=${quote.id} and kind='reponse'`)[0]?.status).toBe("sent");
    expect((await request.post("/api/admin/courrier", { headers: jsonHeaders, data: { action: "whatsapp-received", target: "partner", id: partner.id } })).status()).toBe(200);
    const [received] = await db`select whatsapp_received_at from partner_applications where id=${partner.id}`;
    expect(received.whatsapp_received_at).not.toBeNull();
  } finally {
    await db`delete from quotes where request_key=${orderKey}`;
    await db`delete from partner_applications where organization=${partnerName}`;
  }
});

test("Actualités avec photo ou vidéo et abonnement à double confirmation", async ({ page, context, db, admin, signIn }) => {
  const email = "annonces-confirmees@example.test";
  const pending = "annonces-en-attente@example.test";
  const title = "Annonce fictive de transport";
  await context.addCookies([consent]);
  try {
    await page.goto("/actualites");
    const banner = page.getByRole("region", { name: "Recevoir les actualités" });
    await banner.getByLabel("Votre e-mail").fill(email);
    await banner.getByRole("checkbox").check();
    await banner.getByRole("button", { name: "S’abonner" }).click();
    await expect(banner.getByRole("status")).toContainText("confirmation");
    expect((await context.request.post("/api/actualites/abonnement", { headers: jsonHeaders, data: { action: "subscribe", email: pending, consent: "yes" } })).status()).toBe(202);
    const [confirmation] = await db`select body from mail_outbox where recipient=${email} and kind='confirmation'`;
    const confirmUrl = confirmation.body.match(/http:\/\/localhost:3000\/actualites\/abonnement\?confirmer=[\w-]+/)?.[0];
    expect(confirmUrl).toBeTruthy();
    await page.goto(confirmUrl!);
    expect((await db`select confirmed_at from news_subscribers where email=${email}`)[0].confirmed_at).toBeNull();
    await page.getByRole("button", { name: "Confirmer mon abonnement" }).click();
    await expect(page.getByRole("status")).toContainText("abonnement est confirmé");

    const request = await signIn(admin, context);
    await page.goto("/admin/actualites");
    await page.getByText("Ajouter une actualité", { exact: true }).click();
    await page.getByLabel("Titre", { exact: true }).fill(title);
    const description = "Un contenu fictif pour la recette de publication Arche Business.";
    await page.getByLabel("Description", { exact: true }).fill(description);
    const pixels = await sharp({ create: { width: 64, height: 36, channels: 3, background: "#2f5bff" } }).png().toBuffer();
    await page.getByLabel("Photo ou vidéo").setInputFiles({ name: "fictive.png", mimeType: "image/png", buffer: pixels });
    await page.getByLabel("Description du visuel").fill("Image de recette");
    await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
    await expect(page.getByRole("status")).toContainText("Brouillon enregistré");
    const [post] = await db`select id from news_posts where title=${title}`;
    const id = String(post.id);
    await page.goto(`/actualites/${id}`);
    await expect(page.getByRole("heading", { name: "Cette page n’est plus disponible." })).toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
    expect((await context.request.get(`/api/actualites/${id}/media`)).status()).toBe(404);
    const published = await request.patch("/api/admin/actualites", { headers: jsonHeaders, data: { id, action: "publish", authorized: true, notify: true } });
    expect(published.status(), await published.text()).toBe(200);
    expect(await published.json()).toEqual({ ok: true, queued: 1 });
    const repeated = await request.patch("/api/admin/actualites", { headers: jsonHeaders, data: { id, action: "publish", authorized: true, notify: true } });
    expect(await repeated.json()).toEqual({ ok: true, queued: 0 });
    await page.goto(`/actualites/${id}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("img", { name: "Image de recette" })).toBeVisible();
    const clip = await readFile(new URL("./assets/clip-fictif.webm", import.meta.url));
    const replaced = await request.post("/api/admin/actualites", {
      headers: { origin }, multipart: { id, title, description, mediaAlt: "Clip de recette", authorizedMedia: "on", media: { name: "clip-fictif.webm", mimeType: "video/webm", buffer: clip } },
    });
    expect(replaced.status(), await replaced.text()).toBe(200);
    const video = await context.request.get(`/api/actualites/${id}/media`, { headers: { range: "bytes=0-15" } });
    expect(video.status()).toBe(206);
    expect(video.headers()["content-type"]).toBe("video/webm");
    expect(await video.body()).toEqual(clip.subarray(0, 16));
    await page.reload();
    await expect(page.locator('video[aria-label="Clip de recette"]')).toBeVisible();
    await page.screenshot({ path: "test-results/communication-actualite.png" });
    await expect.poll(async () => (await db`select status from mail_outbox where news_id=${id} and recipient=${email}`)[0]?.status).toBe("sent");
    const [newsletter] = await db`select body from mail_outbox where news_id=${id} and recipient=${email}`;
    const unsubscribeUrl = newsletter.body.match(/http:\/\/localhost:3000\/actualites\/abonnement\?desabonner=[\w-]+/)?.[0];
    expect(unsubscribeUrl).toBeTruthy();
    await page.goto(unsubscribeUrl!);
    await page.getByRole("button", { name: "Me désabonner" }).click();
    await expect(page.getByRole("status")).toContainText("désabonnement");
    expect((await db`select unsubscribed_at from news_subscribers where email=${email}`)[0].unsubscribed_at).not.toBeNull();
    expect((await request.patch("/api/admin/actualites", { headers: jsonHeaders, data: { id, action: "unpublish" } })).status()).toBe(200);
    expect((await context.request.get(`/api/actualites/${id}/media`)).status()).toBe(404);
  } finally {
    await db`delete from news_posts where title=${title}`;
    await db`delete from news_subscribers where email in (${email},${pending})`;
  }
});

test("Une étoile s’interprète dans l’administration avant toute publication", async ({ page, context, db, admin, signIn }) => {
  const displayName = "Avis de recette fictif";
  const comment = "La note de ce témoignage sert à vérifier le parcours de modération.";
  await context.addCookies([consent]);
  try {
    await page.goto("/");
    const reviews = page.getByRole("region", { name: "Témoignages" });
    await reviews.getByRole("radio", { name: "1 étoile · Très insatisfait" }).press("Space");
    await expect(reviews.locator('.review-rating-options [data-filled="true"] svg')).toHaveCSS("fill", "rgb(250, 204, 21)");
    await reviews.getByRole("textbox", { name: "Nom affiché", exact: true }).fill(displayName);
    await reviews.getByLabel("Votre expérience").fill(comment);
    await reviews.getByRole("checkbox").check();
    await reviews.getByRole("button", { name: "Envoyer mon avis" }).click();
    await expect(reviews.getByRole("status")).toContainText("avis a été enregistré");
    await page.reload();
    await expect(reviews).not.toContainText(displayName);
    const [row] = await db`select rating,status from reviews where display_name=${displayName}`;
    expect(row).toEqual({ rating: 1, status: "pending" });
    await signIn(admin, context);
    await page.goto("/admin/temoignages");
    const record = page.getByRole("article").filter({ hasText: displayName });
    await expect(record).toContainText("1 sur 5 · Très insatisfait");
    await expect(record.locator('.review-stars [data-filled="true"] svg')).toHaveCSS("fill", "rgb(250, 204, 21)");
    await page.screenshot({ path: "test-results/communication-avis-admin.png" });
    await record.getByRole("button", { name: "Publier le témoignage" }).click();
    await expect(record.getByRole("status")).toContainText("publié");
    await page.goto("/");
    await expect(reviews.getByText(displayName)).toBeVisible();
    await expect(reviews.getByRole("img", { name: "1 sur 5 · Très insatisfait" })).toBeVisible();
    await expect(reviews.locator('.review-stars [data-filled="true"] svg')).toHaveCSS("fill", "rgb(250, 204, 21)");
    await reviews.screenshot({ path: "test-results/communication-avis-accueil.png" });
  } finally {
    await db`delete from reviews where display_name=${displayName}`;
  }
});

test("Un avis n’est déclaré reçu que si le serveur confirme son enregistrement",async({page})=>{
 await page.route("**/api/temoignages",route=>route.fulfill({status:200,json:{}}));
 await page.goto("/");
 const reviews=page.getByRole("region",{name:"Témoignages"});
 await reviews.getByRole("radio",{name:"4 étoiles · Satisfait"}).press("Space");
 await reviews.getByRole("textbox",{name:"Nom affiché",exact:true}).fill("Client fictif");
 await reviews.getByLabel("Votre expérience").fill("Avis fictif qui doit rester dans le formulaire.");
 await reviews.getByRole("checkbox").check();
 await reviews.getByRole("button",{name:"Envoyer mon avis",exact:true}).click();
 await expect(reviews.getByRole("alert")).toContainText("n’a pas pu être confirmé");
 await expect(reviews.getByLabel("Votre expérience")).toHaveValue("Avis fictif qui doit rester dans le formulaire.");
 await expect(reviews.getByRole("button",{name:"Envoyer mon avis",exact:true})).toBeEnabled();
});
