import { describe, expect, it } from "vitest";
import { OFFERED_CATEGORIES, VENDOR_CATEGORIES, categoryLabel, isMusicKind, isOfferedCategory, isVendorCategory, musicKindLabel, tradeCanBeSaved, vendorTradeLabel } from "./categories";

describe("categories", () => {
  it("names the person or the trade, in French", () => {
    expect(categoryLabel("venue")).toBe("Lieu de réception");
    expect(categoryLabel("caterer")).toBe("Traiteur");
    expect(categoryLabel("cake")).toBe("Pâtissier");
    expect(categoryLabel("wine")).toBe("Caviste");
    expect(categoryLabel("photographer")).toBe("Photographe");
    expect(categoryLabel("dj")).toBe("DJ / Musicien");
    expect(categoryLabel("decor")).toBe("Décorateur");
    expect(categoryLabel("hair")).toBe("Coiffure et maquillage");
    expect(categoryLabel("makeup")).toBe("Coiffure et maquillage");
    expect(categoryLabel("attire")).toBe("Créateur de robes et costumes");
    expect(categoryLabel("stationery")).toBe("Papetier");
    expect(categoryLabel("transport")).toBe("Transport avec chauffeur");
    expect(categoryLabel("other")).toBe("Autre");
    expect(categoryLabel("beauty")).toBe("Coiffure et maquillage");
    expect(OFFERED_CATEGORIES).toEqual([
      "venue",
      "caterer",
      "photographer",
      "videographer",
      "dj",
      "planner",
      "florist",
      "hair",
      "attire",
    ]);
    expect(isOfferedCategory("other")).toBe(false);
    expect(isOfferedCategory("cake")).toBe(false);
    expect(isVendorCategory("other")).toBe(true);
    expect(isVendorCategory("cake")).toBe(true);
    expect(tradeCanBeSaved("hair", null)).toBe(true);
    expect(tradeCanBeSaved("other", null)).toBe(false);
    expect(tradeCanBeSaved("cake", "cake")).toBe(true);
    expect(tradeCanBeSaved("other", "other")).toBe(true);
    for (const category of VENDOR_CATEGORIES) {
      expect(categoryLabel(category).length).toBeGreaterThan(1);
    }
  });

  it("affiche le métier du profil, puis celui de l'invitation", () => {
    expect(vendorTradeLabel("photographer")).toBe("Photographe");
    expect(vendorTradeLabel(null, "dj")).toBe("DJ / Musicien");
    expect(vendorTradeLabel("other", "florist")).toBe("Fleuriste");
    expect(vendorTradeLabel(null, null)).toBe("Prestataire");
  });

  it("keeps a music type the vendor can choose", () => {
    expect(isMusicKind("orchestra")).toBe(true);
    expect(musicKindLabel("choir")).toBe("Chorale");
    expect(isVendorCategory("band")).toBe(false);
  });
});
