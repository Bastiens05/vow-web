import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("vendor home legal line", () => {
  it("keeps legal links on the vendor home without the tall footer", () => {
    const home = readFileSync("src/components/wedding/vendor-home-screen.tsx", "utf8");
    const legal = readFileSync("src/components/wedding/vendor-home-legal.tsx", "utf8");
    const css = readFileSync("src/styles/vendor-desk.css", "utf8");
    expect(home).toContain("VendorHomeLegal");
    expect(legal).toContain('href="/cgv"');
    expect(legal).toContain('href="/mentions-legales"');
    expect(legal).toContain('href="/confidentialite"');
    expect(legal).toContain("CookieManageButton");
    expect(css).toContain("body:has(.mqv-home) .rl-legal-foot");
    expect(css).toContain("body:has(.mqv-home) .vow-tab-clearance");
    expect(css).not.toContain("body:has(.mqv) .cookie-banner");
    expect(readFileSync("src/app/layout.tsx", "utf8")).toContain("<CookieConsent measurementId={measurementId} />");
  });

  it("marks the inbox conversation read from Messages", () => {
    const page = readFileSync("src/app/(chrome)/messages/page.tsx", "utf8");
    expect(page).toContain("MarkThreadRead");
    expect(page).toContain("mobileOpen={opened}");
  });

  it("drops the quote sheet below the trial banner", () => {
    const css = readFileSync("src/styles/mockups.css", "utf8");
    expect(css).toContain("top:var(--rl-trial-offset, 0px)");
    expect(css).toContain(".mq-dossiers.sheet-open .p-top .x{display:none}");
    const close = readFileSync("src/components/alerts/dossier-sheet-close.tsx", "utf8");
    expect(close).toContain('aria-label="Fermer"');
    const layout = readFileSync("src/app/(chrome)/layout.tsx", "utf8");
    expect(layout).toContain("DossierSheetClose");
  });
});
