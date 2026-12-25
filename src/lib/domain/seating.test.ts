import { describe, expect, it } from "vitest";
import { canPlaceGuest, seatedAt, shapeLabel, tableIsFull, unseated } from "./seating";

const guests = [
  { id: "a", tableId: "t1" },
  { id: "b", tableId: null },
  { id: "c", tableId: "t1" },
];

describe("plan de table", () => {
  it("nomme la forme", () => {
    expect(shapeLabel("round")).toBe("Ronde");
    expect(shapeLabel("rect")).toBe("Rectangulaire");
  });

  it("sépare les invités placés et signale une table pleine", () => {
    expect(unseated(guests).map((guest) => guest.id)).toEqual(["b"]);
    expect(seatedAt(guests, "t1")).toHaveLength(2);
    expect(tableIsFull(8, 8)).toBe(true);
    expect(tableIsFull(7, 8)).toBe(false);
    expect(canPlaceGuest({ seated: 8, capacity: 8, alreadyThere: false })).toBe(false);
    expect(canPlaceGuest({ seated: 8, capacity: 8, alreadyThere: true })).toBe(true);
    expect(canPlaceGuest({ seated: 3, capacity: 8, alreadyThere: false })).toBe(true);
  });
});
