import { describe, expect, it } from "vitest";
import { vendorHomeCaption } from "./vendor-home-caption";

describe("vendorHomeCaption", () => {
  it("places the trade and the french day under the greeting", () => {
    expect(vendorHomeCaption("Photographe", "2027-01-02")).toBe("Photographe · samedi 2 janvier");
  });

  it("falls back to Prestataire when the trade is empty", () => {
    expect(vendorHomeCaption("  ", "2027-01-02")).toBe("Prestataire · samedi 2 janvier");
  });
});
