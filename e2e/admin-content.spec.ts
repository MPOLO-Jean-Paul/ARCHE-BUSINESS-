import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import sharp from "sharp";
import { otpCode, sealOtp } from "../src/lib/otp";

const origin = "http://localhost:3000";
const validHeaders = { origin, "content-type": "application/json" };

test("Un administrateur publie et retire les visuels, le contenu et les prestations", async ({ page, request }) => {
  test.setTimeout(90000);
  const db = postgres(process.env.DATABASE_URL!, { max: 1 });
  const suffix = randomUUID().slice(0, 8);
  const email = `editeur-${suffix}@example.test`;
  const slug = `fret-recette-${suffix}`;
  const name = `Couverture de recette ${suffix}`;
  const password = "recette-editeur-uniquement-123";
  const totp = process.env.ADMIN_TOTP_SECRET!;
  let asset: string | undefined;
  const [previous] = await db`select data, updated_at from site_content where id = 1`;
  const [previousPlacement] = await db`select mode, media_id from site_media_placements where slot = 'accueil'`;
  try {
    expect((await request.patch("/api/admin/media", { headers: validHeaders, data: { action: "placement", slot: "accueil", value: "hidden" } })).status()).toBe(401);
    await db`insert into users(email,password_hash,role,otp_cipher) values(${email},${await bcrypt.hash(password, 10)},'admin',${sealOtp(totp)})`;
    await page.context().addCookies([{ name: "arche_privacy", value: "v1.necessary", url: origin }]);
    await page.goto("/admin");
    await page.getByLabel("E-mail", { exact: true }).fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page.getByLabel("Code de sécurité (administrateurs)").fill(otpCode(totp, Math.floor(Date.now() / 30000)));
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
    await page.getByRole("link", { name: "Médiathèque", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Médiathèque", exact: true, level: 1 })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Emplacement", exact: true })).toHaveValue("accueil");
    const upload = page.getByRole("region", { name: "Ajouter une image", exact: true });
    const pixels = await sharp({ create: { width: 50, height: 30, channels: 3, background: "#083f72" } }).png().toBuffer();
    await upload.getByLabel("Fichier image").setInputFiles({ name: "recette.png", mimeType: "image/png", buffer: pixels });
    await upload.getByLabel("Nom de l’image").fill(name);
    await upload.getByLabel("Texte alternatif").fill("Visuel de fret de recette");
    await upload.getByRole("button", { name: "Ajouter à la médiathèque" }).click();
    await expect(page.getByRole("region", { name: "Médiathèque", exact: true }).getByText(name, { exact: true })).toBeVisible();
    asset = (await db`select id from site_media where name = ${name}`)[0].id;
    expect((await request.get(`/api/admin/media/${asset}`)).status()).toBe(404);
    expect((await request.get(`/api/media/accueil?v=${asset}`)).status()).toBe(404);
    await page.getByLabel("Image affichée").selectOption(asset!);
    await page.getByRole("button", { name: "Enregistrer l’emplacement" }).click();
    await expect(page.getByText("Emplacement enregistré.")).toBeVisible();
    await page.goto("/");
    const cover = page.getByRole("img", { name: "Visuel de fret de recette" });
    await expect(cover).toBeVisible();
    await cover.evaluate((image: HTMLImageElement) => image.decode());
    const published = await request.get(`/api/media/accueil?v=${asset}`);
    expect(published.headers()["content-type"]).toContain("image/webp");
    expect(published.headers()["cache-control"]).toBe("no-store");

    await page.goto("/admin/contenu");
    await page.getByLabel("Introduction de l’accueil").fill(`Présentation publique ${suffix}`);
    await page.getByRole("button", { name: "Ajouter une question" }).click();
    const newFaq = page.getByRole("group", { name: "Question 5", exact: true });
    await newFaq.getByLabel("Question", { exact: true }).fill("Comment tester cette publication ?");
    await newFaq.getByLabel("Réponse", { exact: true }).fill("En ouvrant la vitrine après publication.");
    await page.getByRole("button", { name: "Publier sur le site", exact: true }).click();
    await expect(page.getByText("Les modifications sont publiées.")).toBeVisible();
    await page.goto("/");
    await expect(page.getByText(`Présentation publique ${suffix}`)).toBeVisible();
    await expect(page.getByText("Comment tester cette publication ?")).toBeVisible();

    await page.goto("/admin/prestations");
    await page.getByText("Nouvelle prestation", { exact: true }).click();
    const service = page.locator(".admin-new-service");
    await service.getByLabel("Nom", { exact: true }).fill("Fret de recette");
    await service.getByLabel("Identifiant dans l’adresse web").fill(slug);
    await service.getByLabel("Délai", { exact: true }).fill("3 jours");
    await service.getByLabel("Pictogramme").selectOption("truck");
    await service.getByLabel("Mettre en avant sur l’accueil").check();
    await service.getByRole("button", { name: "Ajouter la prestation" }).click();
    await expect(page.getByText("Prestation ajoutée au catalogue.")).toBeVisible();
    await page.goto(`/services/${slug}`);
    await expect(page.getByRole("heading", { name: "Fret de recette", exact: true })).toBeVisible();
    await page.goto("/admin/prestations");
    const record = page.locator(".admin-service-edit").filter({ hasText: "Fret de recette" });
    await record.getByText("Fret de recette", { exact: true }).click();
    page.once("dialog", dialog => dialog.accept());
    await record.getByRole("button", { name: "Retirer du catalogue" }).click();
    await expect(record.getByText("Archivée", { exact: true })).toBeVisible();
    await page.goto(`/services/${slug}`);
    await expect(page.getByRole("heading", { name: "Cette page n’est plus disponible." })).toBeVisible();
    expect(await (await request.get("/api/services")).json()).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: slug })]));
    await page.goto("/admin/demandes");
    await page.getByRole("button", { name: "Prestation", exact: true }).click();
    await expect(page.getByRole("option", { name: "Fret de recette (archivée)", exact: true })).toBeVisible();

    await page.goto("/admin/medias");
    const media = page.locator(".admin-media-record").filter({ hasText: name });
    await media.getByText(name, { exact: true }).click();
    page.once("dialog", dialog => dialog.accept());
    await media.getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(media).toHaveCount(0);
    expect((await request.get(`/api/media/accueil?v=${asset}`)).status()).toBe(404);
    await page.goto("/");
    await expect(page.locator(".customer-image img")).toHaveCount(0);
  } finally {
    if (asset) {
      await db`delete from site_media_placements where media_id = ${asset}`;
      await db`delete from site_media where id = ${asset}`;
    }
    if (previousPlacement) await db`insert into site_media_placements(slot, mode, media_id) values('accueil', ${previousPlacement.mode}, ${previousPlacement.media_id}) on conflict(slot) do update set mode = excluded.mode, media_id = excluded.media_id`;
    else await db`delete from site_media_placements where slot = 'accueil'`;
    await db`delete from site_media where name = ${name}`;
    await db`delete from services where id = ${slug}`;
    if (previous) await db`update site_content set data = ${JSON.stringify(previous.data)}::text::jsonb, updated_at = ${previous.updated_at} where id = 1`;
    else await db`delete from site_content where id = 1`;
    await db`delete from audit where actor in (select id from users where email = ${email})`;
    await db`delete from sessions where user_id in (select id from users where email = ${email})`;
    await db`delete from users where email = ${email}`;
    await db.end();
  }
});
