import { test, expect } from "./fixtures";

test("Navigation administrative mobile · tiroir et formulaire d’annuaire", async ({ context, page, admin, signIn }) => {
  await signIn(admin, context);
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
  await page.getByRole("button", { name: "Menu administratif" }).click();
  const menu = page.locator("#admin-drawer");
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Partenaires", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/annuaire#partenaires$/);
  await expect(menu).toBeHidden();
  await page.locator("#partenaires").getByText("Ajouter un partenaire", { exact: true }).click();
  await expect(page.getByLabel("Date de début du partenariat")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(394);
  await page.screenshot({ path: "test-results/recette-annuaire-mobile.png", fullPage: true });
});

test("Navigation administrative bureau · catalogue, médiathèque et filtres", async ({ context, page, admin, signIn }) => {
  await signIn(admin, context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin");
  const navigation = page.locator(".admin-workspace-sidebar");
  await expect(navigation).toBeVisible();
  const themeIcon = page.locator(".admin-topbar").getByRole("button", { name: "Thème sombre" }).locator("svg.lucide-contrast");
  await expect(themeIcon).toHaveCSS("stroke-width", "1.9px");
  await navigation.getByRole("link", { name: "Prestations et tarifs", exact: true }).click();
  await expect(page.locator(".admin-service-edit")).toHaveCount(10);
  await navigation.getByRole("link", { name: "Devis et commandes", exact: true }).click();
  await expect(page.getByRole("searchbox", { name: "Rechercher" })).toBeVisible();
  await navigation.getByRole("link", { name: "Médiathèque", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Médiathèque", level: 1 })).toBeVisible();
  const footer = page.locator(".admin-private-footer");
  await expect(footer).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.screenshot({ path: "test-results/recette-mediatheque-bureau.png", fullPage: true });
  await footer.getByRole("button", { name: "Préférences de cookies" }).click();
  await expect(page.getByRole("dialog", { name: "Préférences de cookies" })).toBeVisible();
});
