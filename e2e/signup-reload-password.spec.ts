import { expect, test } from "@playwright/test";

const password = "MotdepasseTest";

test("reload at step 6 keeps the password field and signs in with all 14 characters", async ({ page }) => {
  const email = `vow-test+${Date.now()}@bastiensellier.com`;
  test.info().annotations.push({ type: "account", description: email });

  await page.addInitScript(() => {
    localStorage.setItem("ringlink-cookie-consent", JSON.stringify({ choice: "refused", at: Date.now() }));
  });
  await page.goto("/inscription?role=vendor");
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();

  const photographer = page.getByRole("button", { name: "Photographe", exact: true });
  await expect(async () => {
    await photographer.click();
    await expect(photographer).toHaveClass(/is-on/);
  }).toPass();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByRole("heading", { name: "Comment vous présenter ?" })).toBeVisible();
  await page.getByLabel("Prénom").fill("Camille");
  await page.getByLabel("Nom", { exact: true }).fill("Durand");
  await page.getByLabel("Nom commercial").fill("Studio Durand");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "EI micro", exact: true }).click();
  await page.getByLabel("Adresse professionnelle").fill("12 rue des Lilas");
  await page.getByLabel("Code postal").fill("75011");
  await page.getByLabel("Ville").fill("Paris");
  await page.getByLabel("SIRET").fill("732 829 320 00074");
  await page.getByRole("button", { name: "Oui", exact: true }).click();
  await page.getByLabel("Médiateur de la consommation").fill("Société Médiation Professionnelle");
  await page.getByLabel("Site du médiateur").fill("https://www.mediateur-consommation-smp.fr");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Je confirme ces mentions légales. Elles figureront sur mes devis et factures.").check();
  await page.getByLabel("J’accepte les CGV et les CGU.").check();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Mentions et conditions" })).toBeVisible();
  const field = page.getByLabel("Mot de passe");
  await field.pressSequentially(password, { delay: 20 });
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(password);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.waitForURL("**/inscription/bienvenue");

  await page.goto("/connexion");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("**/espace**");
});
