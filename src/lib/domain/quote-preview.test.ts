import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SAMPLE_QUOTE } from "./quote-preview";

describe("aperçu du devis", () => {
  it("affiche un modèle HTML et un téléchargement PDF secondaire", () => {
    const page = readFileSync("src/app/(chrome)/apercu/devis/page.tsx", "utf8");
    expect(page).toContain("Aperçu du devis");
    expect(page).toContain("SAMPLE_QUOTE");
    expect(page).toContain("/api/quotes/apercu/pdf");
    expect(page).not.toContain("redirect(`/api/quotes/");
    expect(SAMPLE_QUOTE.numberLabel).toMatch(/^D-/);
  });
});
