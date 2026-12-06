import { expect, test } from "@playwright/test";

const wedding = "11111111-1111-4111-8111-111111111111";

test.use({ viewport: { width: 390, height: 844 } });

test("l'onglet Messages ouvre la liste, prestataire et couple", async ({ page }) => {
  await page.goto("/apercu/messagerie?role=vendor&ecran=dossier");
  await expect(page.getByRole("heading", { name: "Léa & Hugo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Messages" })).toHaveCount(0);
  const vendorTab = page.getByRole("navigation").getByRole("link", { name: "Messages" });
  await expect(vendorTab).toHaveAttribute("data-production-href", "/messages");
  await vendorTab.click();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Léa & Hugo/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Inès & Marc/ })).toBeVisible();
  await expect(page.getByLabel("Écrire")).toHaveCount(0);
  await page.getByRole("link", { name: /Léa & Hugo/ }).click();
  await expect(page.getByRole("heading", { name: "Léa & Hugo" })).toBeVisible();
  await expect(page.getByLabel("Écrire")).toBeVisible();
  const vendorBack = page.getByRole("link", { name: "Retour aux messages" });
  await expect(vendorBack).toHaveAttribute("data-production-href", "/messages");
  await vendorBack.click();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
  await expect(page.getByLabel("Écrire")).toHaveCount(0);

  await page.goto(`/apercu/messagerie?role=couple&ecran=fil`);
  await expect(page.getByRole("heading", { name: "Atelier Lumière" })).toBeVisible();
  const coupleTab = page.getByRole("navigation").getByRole("link", { name: "Messages" });
  await expect(coupleTab).toHaveAttribute("data-production-href", `/mariage/${wedding}/messages`);
  await coupleTab.click();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Atelier Lumière/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Table & Vin/ })).toBeVisible();
  await expect(page.getByLabel("Écrire")).toHaveCount(0);
  await page.getByRole("link", { name: /Atelier Lumière/ }).click();
  await page.getByRole("link", { name: "Retour aux messages" }).click();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Atelier Lumière" })).toHaveCount(0);
});

test("le bandeau d'inscription n'est plus sur l'espace", async ({ page }) => {
  await page.goto("/apercu/toast");
  await expect(page.getByRole("heading", { name: "Accueil" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByText("Nouveau compte prestataire")).toHaveCount(0);
});
