import { expect, test, type Page } from "@playwright/test";

test("l'accueil couple occupe le desktop et le mobile garde la barre", async ({ page }) => {
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/apercu/accueil");
    await expect(page.getByRole("region", { name: "Aujourd'hui" })).toBeVisible();
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const measures = await measureHome(page);
    expect(measures.heroWidth, `hero ${width}`).toBeGreaterThan(width === 1024 ? 900 : 1000);
    expect(Math.abs(measures.heroLeft - measures.heroRight), `centrage ${width}`).toBeLessThan(8);
    expect(measures.heroTop, `chevauchement ${width}`).toBeGreaterThan(measures.headerBottom);
    await expect(page.getByRole("heading", { name: "Jour J" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Préparer" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Prestataires" })).toBeVisible();
    expect(measures.tile, `tuile ${width}`).toBeGreaterThanOrEqual(88);
    expect(measures.icon, `icone ${width}`).toBeGreaterThanOrEqual(24);
    expect(measures.label, `libelle ${width}`).toBeGreaterThanOrEqual(15);
    expect(measures.fabTop, `bouton ${width}`).toBeGreaterThan(measures.heroBottom);
    expect(measures.fabLeft, `bouton ${width}`).toBeGreaterThan(width / 2);
    await expect(page.getByText("10 invités")).toBeVisible();
    await expect(page.getByText("…")).toHaveCount(0);
    await page.screenshot({ path: `/opt/cursor/artifacts/accueil-${width}.png` });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/apercu/accueil");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const mobile = await measureHome(page);
  expect(mobile.columns).toBe(3);
  expect(mobile.tile).toBeLessThan(100);
  const clearance = await page
    .locator("main.vow-tab-clearance")
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingBottom));
  expect(clearance).toBeGreaterThanOrEqual(80);
  await page.screenshot({ path: "/opt/cursor/artifacts/accueil-390.png" });
});

async function measureHome(page: Page) {
  const hero = page.getByRole("region", { name: "Aujourd'hui" });
  const heroBox = await hero.boundingBox();
  if (!heroBox) throw new Error("hero absent");
  const width = page.viewportSize()?.width ?? 0;
  const links = page.getByLabel("Apps").getByRole("link");
  const first = await links.nth(0).boundingBox();
  const third = await links.nth(2).boundingBox();
  const fourth = await links.nth(3).boundingBox();
  const sixth = await links.nth(5).boundingBox();
  const seventh = await links.nth(6).boundingBox();
  if (!first || !third || !fourth || !sixth || !seventh) throw new Error("tuiles absentes");
  const tile = page.getByRole("link", { name: "Budget" });
  const tileBox = await tile.locator("span").first().boundingBox();
  const iconBox = await tile.locator("svg").boundingBox();
  const labelSize = await tile.locator("span").last().evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  const headerBox = await page
    .locator("header")
    .filter({ has: page.getByRole("button", { name: "Nouveautés" }) })
    .boundingBox();
  const fab = await page.getByRole("button", { name: "Assistant VOW" }).boundingBox();
  if (!tileBox || !iconBox || !headerBox || !fab) throw new Error("mesures absentes");
  const columns =
    Math.abs(first.y - sixth.y) < 8 && seventh.y > first.y + 40
      ? 6
      : Math.abs(first.y - third.y) < 8 && fourth.y > first.y + 40
        ? 3
        : 0;
  return {
    heroWidth: heroBox.width,
    heroLeft: heroBox.x,
    heroRight: width - (heroBox.x + heroBox.width),
    heroTop: heroBox.y,
    heroBottom: heroBox.y + heroBox.height,
    headerBottom: headerBox.y + headerBox.height,
    columns,
    tile: tileBox.width,
    icon: iconBox.width,
    label: labelSize,
    fabTop: fab.y,
    fabLeft: fab.x,
  };
}
