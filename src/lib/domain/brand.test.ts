import { describe, expect, it } from "vitest";
import { presentStoredBrand } from "./brand";

describe("presentStoredBrand", () => {
  it("rewrites the legacy sentences still produced by SQL", () => {
    expect(presentStoredBrand("VOW vous offre Pro pendant un an, puis -40 % à vie.")).toBe(
      "Ringlink vous offre Pro pendant un an, puis -40 % à vie.",
    );
    expect(presentStoredBrand("Rendez-vous VOW")).toBe("Rendez-vous Ringlink");
    expect(presentStoredBrand("VOW · Jour J")).toBe("Ringlink · Jour J");
  });

  it("leaves invite codes unchanged", () => {
    expect(presentStoredBrand("VOW-AB12CD34")).toBe("VOW-AB12CD34");
  });
});
