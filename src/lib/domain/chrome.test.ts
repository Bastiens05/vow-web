import { describe, expect, it } from "vitest";
import { backTarget, isPublicPath, isTopLevelPath, needsSpaceBack } from "./chrome";

describe("isPublicPath", () => {
  it("keeps marketing, auth, showcase and quote requests public", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/connexion")).toBe(true);
    expect(isPublicPath("/inscription")).toBe(true);
    expect(isPublicPath("/demande/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/p/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/espace")).toBe(false);
    expect(isPublicPath("/mariages")).toBe(false);
  });
});

describe("backTarget", () => {
  it("gives top-level tabs no back link, including the weddings list", () => {
    for (const path of ["/espace", "/mariages", "/demandes", "/nouveautes", "/reglages", "/coffre-fort", "/galerie"]) {
      expect(backTarget(path, "vendor", false)).toBeNull();
      expect(isTopLevelPath(path)).toBe(true);
    }
  });

  it("sends a wedding back to the list, and a sheet back to the wedding", () => {
    expect(backTarget("/mariage/abc", "vendor", false)).toEqual({ label: "Mariages", href: "/mariages" });
    expect(backTarget("/mariage/abc", "couple", true)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)).toEqual({ label: "Mariages", href: "/mariages" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)?.href).not.toBe("/mariage/abc/devis");
  });

  it("renvoie les comptes confiés vers l'agent", () => {
    expect(backTarget("/agent/comptes", "vendor", false)).toEqual({ label: "Agent", href: "/agent" });
  });
});

describe("needsSpaceBack", () => {
  it("montre la flèche sur les menus et les sous-écrans, pas sur l'accueil", () => {
    expect(needsSpaceBack("/espace")).toBe(false);
    expect(needsSpaceBack("/connexion")).toBe(false);
    expect(needsSpaceBack("/agent")).toBe(true);
    expect(needsSpaceBack("/agent/comptes")).toBe(true);
    expect(needsSpaceBack("/messages")).toBe(true);
    expect(needsSpaceBack("/galerie")).toBe(true);
    expect(needsSpaceBack("/mariages")).toBe(true);
    expect(needsSpaceBack("/dossiers")).toBe(true);
    expect(needsSpaceBack("/comptabilite")).toBe(true);
    expect(needsSpaceBack("/marketing")).toBe(true);
    expect(needsSpaceBack("/avis")).toBe(true);
    expect(needsSpaceBack("/tresorerie")).toBe(true);
    expect(needsSpaceBack("/reglages")).toBe(true);
    expect(needsSpaceBack("/mariage/abc/messages")).toBe(true);
    expect(needsSpaceBack("/mariage/abc/devis")).toBe(true);
  });
});
