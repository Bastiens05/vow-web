import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";

const TEXT = 4.5;
const LARGE = 3;

describe("contraste de l'accueil", () => {
  it("passe WCAG AA sur les tuiles, le badge et le widget", () => {
    expect(contrastRatio("#1c1b19", "#fbf8f3")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#1c1b19", "#f7f3ec")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#f7f3ec", "#1c1b19")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#f7f3ec", "#121110")).toBeGreaterThanOrEqual(LARGE);
    expect(contrastRatio("#d9d4cc", "#121110")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#3e3933", "#f7f3ec")).toBeGreaterThanOrEqual(TEXT);
  });

  it("rend l'onglet actif ivoire lisible sur la barre sombre", () => {
    const bar = "#0A0A0A";
    const active = "#F5F1EA";
    const idle = "#d4cdc2";
    expect(contrastRatio(active, bar)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio(active, bar)).toBeGreaterThanOrEqual(LARGE);
    expect(contrastRatio(idle, bar)).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#c8a46a", "#f7f3ec")).toBeLessThan(LARGE);
  });

  it("passe WCAG AA en mode sombre", () => {
    expect(contrastRatio("#f7f3ec", "#121110")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#f7f3ec", "#1b1a18")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#d4cdc2", "#121110")).toBeGreaterThanOrEqual(TEXT);
    expect(contrastRatio("#121110", "#f7f3ec")).toBeGreaterThanOrEqual(TEXT);
  });
});
