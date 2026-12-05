import sharp from "sharp";
import { test, expect, fixtureId, jsonHeaders, origin } from "./fixtures";

test("Annuaire · la publication et le retrait bornent l’accès au visuel", async ({ context, request, db, admin, signIn }) => {
  const name = "Membre fictif annuaire";
  try {
    const api = await signIn(admin, context);
    const image = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#083f72" } }).png().toBuffer();
    const create = await api.post("/api/admin/annuaire", { headers: { origin }, multipart: {
      kind: "member", name, subtitle: "Logistique fictive", position: "1", published: "on", authorized: "on",
      image: { name: "fictif.png", mimeType: "image/png", buffer: image },
    } });
    expect(create.status(), await create.text()).toBe(200);
    const { id } = await create.json();
    const page = await context.newPage();
    await page.goto("/a-propos");
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    const publicImage = await request.get(`/api/annuaire/image/${id}`);
    expect(publicImage.headers()["content-type"]).toContain("image/webp");
    expect((await sharp(await publicImage.body()).metadata()).format).toBe("webp");
    expect((await request.get(`/api/admin/annuaire/image/${id}`)).status()).toBe(404);
    const withdraw = await api.post("/api/admin/annuaire", { headers: { origin }, multipart: { id, kind: "member", name, subtitle: "Logistique fictive" } });
    expect(withdraw.status()).toBe(200);
    expect((await request.get(`/api/annuaire/image/${id}`)).status()).toBe(404);
    expect((await api.get(`/api/admin/annuaire/image/${id}`)).status()).toBe(200);
  } finally { await db`delete from directory_entries where name=${name}`; }
});

test("Adhésion fictive · acceptation privée puis publication explicite", async ({ context, request, db, admin, signIn }) => {
  const organization = "Partenaire fictif en recette", requestKey = fixtureId("adhesion-fictive");
  try {
    const api = await signIn(admin, context);
    const application = { requestKey, organization, contactName: "Contact fictif privé", email: "contact-fictif@example.test", phone: "+243999001021", sector: "Logistique fictive", message: "Demande fictive de partenariat.", consent: "yes" };
    expect((await request.post("/api/partenariats", { headers: jsonHeaders, data: application })).status()).toBe(201);
    const [entry] = await db`select id from partner_applications where request_key=${requestKey}`;
    expect((await api.patch("/api/admin/annuaire", { headers: jsonHeaders, data: { id: entry.id, action: "approve" } })).status()).toBe(200);
    const [partner] = await db`select id,published from directory_entries where name=${organization}`;
    expect(partner.published).toBe(false);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByText(organization, { exact: true })).toHaveCount(0);
    const image = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#ee841e" } }).png().toBuffer();
    const publish = await api.post("/api/admin/annuaire", { headers: { origin }, multipart: {
      id: partner.id, kind: "partner", name: organization, subtitle: "Secteur fictif", description: "Collaboration exclusivement fictive.", partnershipStartedOn: "2026-01-15", authorized: "on", published: "on",
      image: { name: "logo-fictif.png", mimeType: "image/png", buffer: image },
    } });
    expect(publish.status(), await publish.text()).toBe(200);
    await page.reload();
    await expect(page.getByText(organization, { exact: true })).toBeVisible();
    await expect(page.getByText(application.contactName, { exact: true })).toHaveCount(0);
  } finally {
    await db`delete from partner_applications where request_key=${requestKey}`;
    await db`delete from directory_entries where name=${organization}`;
  }
});
