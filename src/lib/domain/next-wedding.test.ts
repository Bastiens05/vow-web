import { describe, expect, it } from "vitest";
import { nextVendorWedding } from "./next-wedding";

describe("nextVendorWedding", () => {
  it("ouvre le prochain mariage à venir, sinon le plus récent", () => {
    const weddings = [
      { id: "past", wedding_date: "2026-06-01" },
      { id: "later", wedding_date: "2027-09-12" },
      { id: "next", wedding_date: "2027-04-24" },
    ];
    expect(nextVendorWedding(weddings, "2026-12-21")?.id).toBe("next");
    expect(nextVendorWedding([{ id: "past", wedding_date: "2026-06-01" }], "2026-12-21")?.id).toBe("past");
    expect(nextVendorWedding([], "2026-12-21")).toBeNull();
  });
});
