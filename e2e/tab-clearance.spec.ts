import { expect, test, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { passVendorWelcome, revealPasswordSignup } from "./password-auth";

const password = "VowTest2026!";

test("la barre du bas dégage le contenu, même chargé, et Pratique reste lisible", async ({ page, browser }) => {
  test.skip(
    process.env.PLAYWRIGHT_ALLOW_SIGNUP !== "1",
    "Inscription désactivée : ces tests écrivaient dans la base de production.",
  );
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "html { scroll-behavior: auto !important; }";
    document.documentElement.append(style);
  });
  const stamp = Date.now().toString(36);
  const vendorEmail = `barre.${stamp}@vow.test`;
  await signUpVendor(page, vendorEmail);
  await passVendorWelcome(page, `Studio ${stamp}`);

  const first = await createWedding(page, "Léa", "Martin", "Hugo", "Bernard", "10/12/2026");
  await createWedding(page, "Inès", "Moreau", "Marc", "Dupond", "20/06/2027");
  await addShot(page, first);
  await addDocument(page, first, stamp);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/mariage/${first}`);
  await expect(page.getByRole("region", { name: "Aujourd'hui" })).toBeVisible();
  await expect(page.getByText("Météo du jour J à l'approche")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ouvrir vow-doc/ })).toBeVisible();
  const header = page.locator("header").first();
  const headerBox = await header.boundingBox();
  const switcherBox = await page.getByText("Changer de mariage").first().boundingBox();
  if (!headerBox || !switcherBox) throw new Error("en-tête absent");
  expect(headerBox.height).toBeLessThanOrEqual(56);
  expect(switcherBox.y).toBeGreaterThanOrEqual(headerBox.y - 1);
  expect(switcherBox.y + switcherBox.height).toBeLessThanOrEqual(headerBox.y + headerBox.height + 2);
  await expect(header.getByText(/Essai ·/)).toBeVisible();
  await assertPadding(page);
  const jour = page.getByRole("list", { name: "Sur place" }).getByRole("link");
  for (let index = 0; index < (await jour.count()); index += 1) await assertAboveBar(page, jour.nth(index));
  await assertClearsWhenScrolled(page, page.getByRole("link", { name: /Documents/ }).first());
  await page.screenshot({ path: "/opt/cursor/artifacts/accueil-photographe-390.png" });
  await assertScrolledClear(page);

  const couple = await browser.newContext();
  const couplePage = await couple.newPage();
  await couplePage.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "html { scroll-behavior: auto !important; }";
    document.documentElement.append(style);
  });
  await signUpCouple(couplePage, `maries.${stamp}@vow.test`);
  await couplePage.goto("/espace");
  const coupleHref = await couplePage.getByRole("link", { name: /Jour J/ }).first().getAttribute("href");
  const coupleId = coupleHref?.match(/\/mariage\/([^/]+)/)?.[1] ?? "";
  await couplePage.goto(`/mariage/${coupleId}/jour`);
  await couplePage.getByLabel("Étape").fill("Cérémonie");
  await couplePage.getByLabel("Heure").fill("15:00");
  await couplePage.getByRole("button", { name: "Ajouter l'étape" }).click();
  await expect(couplePage.getByRole("heading", { name: "Cérémonie" }).first()).toBeVisible();
  await addShot(couplePage, coupleId);
  await addDocument(couplePage, coupleId, `${stamp}-c`);
  await couplePage.setViewportSize({ width: 390, height: 844 });
  await couplePage.goto(`/mariage/${coupleId}`);
  await expect(couplePage.getByRole("region", { name: "Aujourd'hui" })).toBeVisible();
  await expect(couplePage.getByText(/Prochain moment/)).toBeVisible();
  const firstGroup = couplePage.getByRole("list", { name: "Sur place" }).getByRole("link");
  for (let index = 0; index < (await firstGroup.count()); index += 1) await assertAboveBar(couplePage, firstGroup.nth(index));
  await assertClearsWhenScrolled(couplePage, couplePage.getByLabel("Apps").getByRole("link").nth(6));
  await couplePage.screenshot({ path: "/opt/cursor/artifacts/accueil-couple-390.png", fullPage: true });
  await assertScrolledClear(couplePage);

  await couplePage.setViewportSize({ width: 1024, height: 768 });
  await couplePage.goto(`/mariage/${coupleId}`);
  const rowTwo = couplePage.getByLabel("Apps").getByRole("link").nth(6);
  await expect(rowTwo).toBeVisible();
  await rowTwo.scrollIntoViewIfNeeded();
  const rowBox = await rowTwo.boundingBox();
  expect(rowBox && rowBox.y).toBeGreaterThanOrEqual(0);
  expect(rowBox && rowBox.y + rowBox.height).toBeLessThanOrEqual(768);
  await couplePage.screenshot({ path: "/opt/cursor/artifacts/accueil-couple-1024.png", fullPage: true });

  await couplePage.setViewportSize({ width: 1280, height: 800 });
  await couplePage.goto(`/mariage/${coupleId}/pratique`);
  const title = couplePage.getByRole("heading", { name: "Le mariage, une seule fois" });
  if (!(await title.isVisible().catch(() => false))) {
    await couplePage.getByLabel("Cérémonie").fill("Jardin des tilleuls, Léognan");
    await couplePage.getByRole("button", { name: "Continuer" }).click();
    await expect(couplePage.getByText("2 / 3")).toBeVisible();
    await couplePage.getByRole("button", { name: "Continuer" }).click();
    await expect(couplePage.getByText("3 / 3")).toBeVisible();
    await couplePage.getByRole("button", { name: /Enregistr/ }).click({ force: true, timeout: 5_000 });
    await couplePage.waitForTimeout(1500);
    await couplePage.reload();
  }
  await expect(title).toBeVisible();
  const clipped = await title.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
  expect(clipped).toBe(false);
  const titleBox = await title.boundingBox();
  const topBar = await couplePage.locator("header:visible").first().boundingBox();
  if (!titleBox || !topBar) throw new Error("titre absent");
  expect(titleBox.y).toBeGreaterThanOrEqual(topBar.y + topBar.height - 1);
  await couple.close();
});

async function assertPadding(page: Page) {
  const bar = await page.locator("[data-vow-tabbar]").boundingBox();
  const pad = await page.locator("main").last().evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingBottom));
  expect(bar).toBeTruthy();
  expect(pad).toBeGreaterThanOrEqual((bar?.height ?? 0) + 16 - 1);
}

async function assertClearsWhenScrolled(page: Page, target: ReturnType<Page["locator"]>) {
  await target.scrollIntoViewIfNeeded();
  await assertAboveBar(page, target);
}

async function assertAboveBar(page: Page, target: ReturnType<Page["locator"]>) {
  const bar = await page.locator("[data-vow-tabbar]").boundingBox();
  const box = await target.boundingBox();
  expect(bar && box && box.y + box.height).toBeLessThanOrEqual((bar?.y ?? 0) - 1);
}

async function assertScrolledClear(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const bar = await page.locator("[data-vow-tabbar]").boundingBox();
  const hint = page.getByText(/Un toucher ouvre/);
  const box = await hint.boundingBox();
  expect(bar && box && box.y + box.height).toBeLessThanOrEqual((bar?.y ?? 0) - 16 + 2);
}

async function addShot(page: Page, weddingId: string) {
  await page.goto(`/mariage/${weddingId}/prises`);
  const field = page.getByLabel("Ajouter");
  if (!(await field.isVisible().catch(() => false))) return;
  await field.fill("Entrée des mariés");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByText("Entrée des mariés").first()).toBeVisible();
}

async function addDocument(page: Page, weddingId: string, stamp: string) {
  await page.goto(`/mariage/${weddingId}/documents`);
  await page.getByRole("button", { name: "Ajouter un document" }).click();
  const file = `/tmp/vow-doc-${stamp}.txt`;
  writeFileSync(file, "contrat");
  await page.locator("input[type=file]").last().setInputFiles(file);
  await expect(page.getByRole("link", { name: "Télécharger" }).first()).toBeVisible({ timeout: 20_000 });
}

async function signUpVendor(page: Page, email: string) {
  await page.goto("/inscription");
  await revealPasswordSignup(page, "Prestataire");
  await page.getByLabel("Nom complet").fill("Camille Barre");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel(/^Mot de passe/).fill(password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/inscription"));
}

async function signUpCouple(page: Page, email: string) {
  await page.goto("/inscription");
  await revealPasswordSignup(page, "Couple");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel(/^Mot de passe/).fill(password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/inscription"), { timeout: 30_000 });
}

async function createWedding(page: Page, one: string, oneLast: string, two: string, twoLast: string, date: string) {
  await page.goto("/espace/mariages/nouveau");
  await page.getByLabel("Prénom", { exact: true }).nth(0).fill(one);
  await page.getByLabel("Nom", { exact: true }).nth(0).fill(oneLast);
  await page.getByLabel("Prénom", { exact: true }).nth(1).fill(two);
  await page.getByLabel("Nom", { exact: true }).nth(1).fill(twoLast);
  await page.getByLabel("Date du mariage").fill(date);
  await page.getByRole("button", { name: "Créer le mariage" }).click();
  await page.waitForURL(/\/mariage\/[0-9a-f-]{36}$/i);
  return page.url().split("/mariage/")[1]?.split(/[?#]/)[0] ?? "";
}
