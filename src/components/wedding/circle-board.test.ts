import { describe, expect, it } from "vitest";
import { circlePeople } from "./circle-board";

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
});
