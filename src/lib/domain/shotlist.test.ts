import { describe, expect, it } from "vitest";
import { DEFAULT_MOMENTS, familyGroups, moveOrder, proposedGroups } from "./shotlist";

describe("shotlist", () => {
  it("regroupe les invités qui partagent un nom de famille", () => {
    expect(familyGroups(["Camille Martin", "Louis Martin", "Léa Bernard", "Noé Bernard", "Ada"])).toEqual([
      { title: "Famille Bernard", people: "Léa Bernard, Noé Bernard" },
      { title: "Famille Martin", people: "Camille Martin, Louis Martin" },
    ]);
  });

  it("propose d'abord les familles choisies par le couple", () => {
    expect(
      proposedGroups(["Camille Martin", "Louis Martin", "Léa Bernard", "Noé Bernard"], [
        { label: "Famille Martin", sideLabel: "Côté Camille", people: ["Camille Martin", "Louis Martin"] },
      ]).map((group) => group.title),
    ).toEqual(["Famille Martin · Côté Camille", "Famille Bernard"]);
  });

  it("prévoit les moments à ne pas manquer", () => {
    expect(DEFAULT_MOMENTS).toContain("Première danse");
    expect(DEFAULT_MOMENTS).toContain("Échange des vœux");
  });

  it("réordonne sans sortir de la liste", () => {
    expect(moveOrder(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moveOrder(["a", "b", "c"], "a", -1)).toEqual(["a", "b", "c"]);
    expect(moveOrder(["a", "b", "c"], "c", 1)).toEqual(["a", "b", "c"]);
  });
});
