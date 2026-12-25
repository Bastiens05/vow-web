import { expect, test } from "@playwright/test";

test("l'og:image des pages légales est celle de l'accueil", async ({ page }) => {
  await page.goto("/");
  const home = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(home).toMatch(/\/og\.png$/);
  expect(home).not.toContain("selliers-projects.vercel.app");
  for (const path of ["/cgu", "/confidentialite", "/mentions-legales"]) {
    await page.goto(path);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", home ?? "");
  }
});
