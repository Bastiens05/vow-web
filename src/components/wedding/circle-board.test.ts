import { describe, expect, it } from "vitest";
import { circlePeople, circlePlacement } from "./circle-board";

describe("circlePeople", () => {
  it("ne garde qu'une fiche par prestataire et par mariage", () => {
    const people = circlePeople("wed", [
      { userId: "a", name: "Atelier Lumière", category: "photographer" },
      { userId: "a", name: "Atelier Lumière", category: "photographer" },
      { userId: "b", name: "Table & Vin", category: "caterer" },
    ]);
    expect(people.map((person) => person.userId)).toEqual(["a", "b"]);
    expect(people[0]?.href).toBe("/mariage/wed/bulle/a");
  });

  it("ne montre un prestataire qu'à un seul endroit selon son statut", () => {
    const people = circlePeople("wed", [
      { userId: "lumiere", name: "Atelier Lumière", category: "photographer" },
      { userId: "vinyl", name: "Vintage Vinyl", category: "dj" },
      { userId: "table", name: "Table & Vin", category: "caterer" },
    ]);
    const placed = circlePlacement(people, { table: "2026-12-01T00:00:00.000Z" });
    expect(placed.ring.map((person) => person.name)).toEqual(["Table & Vin"]);
    expect(placed.pending.map((person) => person.name)).toEqual(["Atelier Lumière", "Vintage Vinyl"]);
  });
});
