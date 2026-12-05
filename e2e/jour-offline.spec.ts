import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("le Jour J reste mis en page après une seule visite, puis hors ligne", async ({ page }) => {
  await page.goto("/apercu/jour-hors-ligne");
  await expect(page.getByRole("heading", { name: "Cérémonie" })).toBeVisible();
  await page.waitForFunction(() => document.documentElement.dataset.jourCached === "1", null, { timeout: 20000 });
  const cached = await page.evaluate(async () => {
    const cache = await caches.open("vow-jour-v2");
    return (await cache.keys()).map((request) => request.url);
  });
  expect(cached.some((url) => url.includes("/apercu/jour-hors-ligne"))).toBe(true);
  expect(cached.some((url) => url.includes("/_next/static/"))).toBe(true);

  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Cérémonie" })).toBeVisible();
  await expect(page.getByText("pas encore enregistré")).toHaveCount(0);
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe("rgb(244, 245, 247)");

  const wedding = "11111111-1111-4111-8111-111111111111";
  await page.goto(`/mariage/${wedding}/carte`);
  await expect(page.getByText("Pas encore disponible hors ligne")).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir le déroulé" })).toHaveAttribute("href", `/mariage/${wedding}/jour`);
  const fallback = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(fallback).toBe("rgb(244, 245, 247)");
  await page.screenshot({ path: "/opt/cursor/artifacts/hors_ligne_carte_390.png" });
  await page.goto(`/mariage/${wedding}/jour`);
  await expect(page.getByText("Pas encore disponible hors ligne")).toBeVisible();
  await page.screenshot({ path: "/opt/cursor/artifacts/hors_ligne_jour_390.png" });
});
