import { test, expect, fixtureId, jsonHeaders, origin } from "./fixtures";

const data = {
  requestKey: fixtureId("devis-fictif"), name: "Client fictif de recette", phone: "+243999001018",
  service: "cargo", origin: "Départ fictif", destination: "Arrivée fictive", weight: "35",
  description: "Marchandise fictive pour la confirmation", consent: "yes",
};

test("Devis fictif · contrôle du minimum, confirmation et idempotence", async ({ request, db }) => {
  try {
    const invalid = await request.post("/api/devis", { headers: jsonHeaders, data: { ...data, weight: "29" } });
    expect(invalid.status()).toBe(400);
    const created = await request.post("/api/devis", { headers: jsonHeaders, data });
    expect(created.status(), await created.text()).toBe(201);
    const { reference } = await created.json();
    expect(reference).toMatch(/^AB-/);
    const replay = await request.post("/api/devis", { headers: jsonHeaders, data });
    expect(replay.status()).toBe(200);
    expect(await replay.json()).toEqual({ reference });
    expect((await request.post("/api/devis", { headers: jsonHeaders, data: { ...data, description: "Version différente" } })).status()).toBe(409);
    const rows = await db`select reference, data, privacy_notice_version from quotes where request_key=${data.requestKey}`;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ reference, data: { name: data.name, weight: 35 }, privacy_notice_version: "2026-12-03" });
  } finally {
    await db`delete from quotes where request_key=${data.requestKey}`;
  }
});

test("Le formulaire fictif affiche la référence de confirmation", async ({ page, db }) => {
  const phone = "+243999001019";
  try {
    await page.context().addCookies([{ name: "arche_privacy", value: "v1.necessary", url: origin }]);
    await page.goto("/devis?service=cargo");
    for (const [name, value] of Object.entries({ name: "Nom fictif", email: "devis-visiteur@example.test", phone, origin: "Départ fictif", destination: "Arrivée fictive", weight: "35", description: "Marchandise fictive" })) {
      await page.locator(`main form [name="${name}"]`).fill(value);
    }
    await page.getByRole("checkbox", { name: /notice de confidentialité/ }).check();
    await page.getByRole("button", { name: "Envoyer ma demande" }).click();
    await expect(page.getByText(/AB-[A-F0-9]{16}/)).toBeVisible();
    expect(await db`select reference from quotes where data->>'phone'=${phone}`).toHaveLength(1);
  } finally {
    await db`delete from quotes where data->>'phone'=${phone}`;
  }
});

// Préserve le correctif historique 96f26b5 sous le parcours multicanal actuel.
test("Un succès HTTP sans référence valide ne confirme pas un devis", async ({ page }) => {
  await page.context().addCookies([{ name: "arche_privacy", value: "v1.necessary", url: origin }]);
  await page.route("**/api/devis", route => route.fulfill({status:200,json:{reference:"invalide"}}));
  await page.goto("/devis?service=cargo");
  for (const [name,value] of Object.entries({name:"Nom fictif",email:"devis-visiteur@example.test",phone:"+243999001019",origin:"Départ fictif",destination:"Arrivée fictive",weight:"35",description:"Marchandise fictive"})) await page.locator(`main form [name="${name}"]`).fill(value);
  await page.getByRole("checkbox",{name:/notice de confidentialité/}).check();
  await page.getByRole("button",{name:"Envoyer ma demande"}).click();
  await expect(page.locator("main form").getByRole("alert")).toContainText("L’enregistrement n’a pas pu être confirmé");
  await expect(page.getByRole("button",{name:"Envoyer ma demande"})).toBeEnabled();
  await expect(page.getByRole("heading",{name:"Demande reçue"})).toHaveCount(0);
});
