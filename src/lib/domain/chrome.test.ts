import { describe, expect, it } from "vitest";
import { backTarget, isImmersivePath, isPublicPath, isRinglinkQuietPath, isTopLevelPath } from "./chrome";

describe("isPublicPath", () => {
  it("keeps marketing, auth, showcase and quote requests public", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/connexion")).toBe(true);
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/inscription")).toBe(true);
    expect(isPublicPath("/demande/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/p/atelier-lumiere")).toBe(true);
    expect(isPublicPath("/ringlink")).toBe(true);
    expect(isPublicPath("/ringlinking")).toBe(false);
    expect(isImmersivePath("/ringlink")).toBe(true);
    expect(isRinglinkQuietPath("/mentions-legales")).toBe(true);
    expect(isRinglinkQuietPath("/ringlink")).toBe(false);
    expect(isPublicPath("/espace")).toBe(false);
    expect(isPublicPath("/mariages")).toBe(false);
  });
});

describe("backTarget", () => {
  it("gives top-level tabs no back link, including the weddings list", () => {
    for (const path of ["/espace", "/mariages", "/demandes", "/nouveautes", "/reglages", "/coffre-fort"]) {
      expect(backTarget(path, "vendor", false)).toBeNull();
      expect(isTopLevelPath(path)).toBe(true);
    }
  });

  it("sends a vendor wedding home back to the vendor home, and a sheet back to that wedding", () => {
    expect(backTarget("/mariage/abc", "vendor", false)).toEqual({ label: "Accueil", href: "/espace" });
    expect(backTarget("/mariage/abc", "couple", true)).toBeNull();
    expect(backTarget("/mariage/abc/devis", "couple", true)).toEqual({ label: "Accueil", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/documents", "couple", true)).toEqual({ label: "Accueil", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/budget", "couple", true)).toEqual({ label: "Accueil", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/messages", "vendor", false)).toEqual({ label: "Messages", href: "/messages" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)).toEqual({ label: "Accueil", href: "/mariage/abc" });
    expect(backTarget("/mariage/abc/devis", "vendor", false)?.href).not.toBe("/mariage/abc/devis");
  });
});
