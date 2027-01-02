import { describe, expect, it } from "vitest";
import { backTarget, isPublicPath, isTopLevelPath, needsSpaceBack } from "./chrome";

describe("isPublicPath", () => {
  it("keeps marketing, auth, showcase and quote requests public", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/connexion")).toBe(true);
    expect(isPublicPath("/inscription")).toBe(true);
    expect(isPublicPath("/demande/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/p/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/contact")).toBe(true);
    expect(isPublicPath("/sous-traitance")).toBe(true);
    expect(isPublicPath("/espace")).toBe(false);
    expect(isPublicPath("/mariages")).toBe(false);
  });
});

describe("backTarget", () => {
  it("keeps the home without a parent, and sends each rubric back home", () => {
    expect(backTarget("/espace", "vendor", false)).toBeNull();
    expect(backTarget("/espace", "couple", false)).toBeNull();
    for (const path of [
      "/mariages",
      "/dossiers",
      "/comptabilite",
      "/marketing",
      "/tresorerie",
      "/reglages",
      "/agent",
      "/messages",
      "/galerie",
      "/livraisons",
      "/coffre-fort",
      "/demandes",
      "/nouveautes",
    ]) {
      expect(backTarget(path, "vendor", false)).toEqual({ label: "Accueil", href: "/espace" });
      expect(needsSpaceBack(path)).toBe(true);
      expect(isTopLevelPath(path)).toBe(true);
    }
  });

  it("sends a wedding sheet to its list or couple home, and a wedding page to the sheet", () => {
    expect(backTarget("/mariage/abc", "vendor", false)).toEqual({ label: "Mariages", href: "/mariages" });
    expect(backTarget("/mariage/abc", "couple", false)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/mariage/abc", "vendor", true)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)).toEqual({ label: "Mariage", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/documents", "vendor", false)).toEqual({ label: "Mariage", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/documents", "couple", false)).toEqual({ label: "Mariage", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)?.href).not.toBe("/mariages");
  });

  it("recomputes the parent from the current path, including agent", () => {
    expect(backTarget("/agent", "vendor", false)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/agent/comptes", "vendor", false)).toEqual({ label: "Agent", href: "/agent" });
    expect(backTarget("/agent", "vendor", false)?.href).not.toBe("/agent");
  });

  it("sends nested pages to their rubric or parent sheet", () => {
    expect(backTarget("/agent/comptes", "vendor", false)).toEqual({ label: "Agent", href: "/agent" });
    expect(backTarget("/espace/mariages/nouveau", "vendor", false)).toEqual({ label: "Mariages", href: "/mariages" });
    expect(backTarget("/espace/profil", "vendor", false)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/espace/rendez-vous", "couple", false)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/compte", "vendor", false)).toEqual({ label: "Réglages", href: "/reglages" });
    expect(backTarget("/mariage/abc/bulle/vendor-1", "couple", false)).toEqual({
      label: "Documents",
      href: "/mariage/abc/bulles",
    });
    expect(backTarget("/mariage/abc/devis/q1", "vendor", false)).toEqual({ label: "Devis", href: "/mariage/abc/devis" });
    expect(backTarget("/mariage/abc/contrat/c1", "vendor", false)).toEqual({ label: "Documents", href: "/mariage/abc/devis" });
    expect(backTarget("/mariage/abc/contrat/c1", "couple", false)).toEqual({ label: "Documents", href: "/mariage/abc/documents" });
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
    expect(needsSpaceBack("/mariage/abc")).toBe(true);
    expect(needsSpaceBack("/mariage/abc/messages")).toBe(true);
    expect(needsSpaceBack("/mariage/abc/devis")).toBe(true);
    expect(needsSpaceBack("/espace/mariages/nouveau")).toBe(true);
  });
});
