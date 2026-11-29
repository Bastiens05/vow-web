import { describe, expect, it } from "vitest";
import { coordinatesOk, isPlaceKind, placeKindLabel } from "./places";

describe("wedding places", () => {
  it("names the four kinds", () => {
    expect(isPlaceKind("lodging")).toBe(true);
    expect(placeKindLabel("preparation")).toBe("Préparatifs");
    expect(isPlaceKind("dinner")).toBe(false);
  });

  it("rejects a coordinate outside the earth", () => {
    expect(coordinatesOk(44.84, -0.58)).toBe(true);
    expect(coordinatesOk(91, 0)).toBe(false);
  });
});
