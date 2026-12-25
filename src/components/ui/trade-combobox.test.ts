import { describe, expect, it } from "vitest";
import { filterTrades, foldTrade } from "./trade-combobox";

describe("métier", () => {
  it("propose les neuf métiers, sans Autre ni les métiers retirés", () => {
    expect(foldTrade("Pâtissier")).toBe("patissier");
    const found = filterTrades("pho");
    expect(found).toContain("photographer");
    expect(found).not.toContain("florist");
    expect(filterTrades("")).toEqual([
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
    expect(filterTrades("aut")).toEqual([]);
    expect(filterTrades("patiss")).toEqual([]);
    expect(filterTrades("coiffure")).toEqual(["hair"]);
  });
});
