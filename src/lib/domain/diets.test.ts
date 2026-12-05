import { describe, expect, it } from "vitest";
import {
  ALLERGENS,
  allergenTotals,
  dietLabel,
  dietNoteIssue,
  dietTotals,
  sharedDietSummary,
  dietsCsv,
  parseAllergens,
  concernedDietCount,
  parseRsvpDiet,
  type DietGuest,
} from "./diets";

const camille: DietGuest = {
  guestId: "1",
  fullName: "Camille Martin",
  diet: "vegetarian",
  allergens: ["gluten", "milk"],
  note: "Pain sans gluten, yaourt toléré",
  recorded: true,
};

describe("compteur de régimes", () => {
  it("compte les invités concernés, pas les types", () => {
    const rows = [
      { diet: "vegetarian", allergens: [] },
      { diet: "vegetarian", allergens: [] },
      { diet: "halal", allergens: [] },
      { diet: "none", allergens: ["gluten"] },
      { diet: "none", allergens: [] },
    ];
    expect(concernedDietCount(rows)).toBe(4);
  });
});

describe("régime du RSVP", () => {
  it("traduit végétarien, sans gluten et halal", () => {
    expect(parseRsvpDiet("Végétarien")).toEqual({ diet: "vegetarian", allergens: [] });
    expect(parseRsvpDiet("sans gluten")).toEqual({ diet: "none", allergens: ["gluten"] });
    expect(parseRsvpDiet("halal")).toEqual({ diet: "halal", allergens: [] });
  });
});

describe("régimes et allergènes", () => {
  it("nomme les 14 allergènes du règlement européen", () => {
    expect(ALLERGENS).toHaveLength(14);
    expect(new Set(ALLERGENS).size).toBe(14);
  });

  it("compte les régimes et les allergènes", () => {
    const rows = [camille, { ...camille, guestId: "2", fullName: "Lina", diet: "child" as const, allergens: ["milk" as const] }];
    expect(dietTotals(rows).map((row) => `${row.label}:${row.count}`)).toEqual(["Végétarien:1", "Enfant:1"]);
    expect(allergenTotals(rows).map((row) => `${row.label}:${row.count}`)).toEqual(["Gluten:1", "Lait:2"]);
  });

  it("partage des totaux, jamais un nom", () => {
    const rows = [
      ...Array.from({ length: 8 }, () => ({ diet: "vegetarian" as const, allergens: [] as const })),
      { diet: "none" as const, allergens: ["gluten"] as const, fullName: "Camille Martin" },
      { diet: "none" as const, allergens: ["gluten"] as const, fullName: "Adam Bernard" },
    ];
    const summary = sharedDietSummary(rows);
    expect(summary).toBe("8 végétariens, 2 sans gluten");
    expect(summary).not.toMatch(/Camille|Adam/);
  });

  it("refuse un e-mail ou un téléphone dans la précision", () => {
    expect(dietNoteIssue("trace de sésame")).toBeNull();
    expect(dietNoteIssue("écrire à ada@example.com")).toMatch(/e-mail/);
    expect(dietNoteIssue("appeler le 06 12 34 56 78")).toMatch(/téléphone/);
  });

  it("n'accepte que les codes connus", () => {
    expect(parseAllergens(["milk", "milk", "gluten"])).toEqual(["gluten", "milk"]);
    expect(parseAllergens(["telephone"])).toBeNull();
  });

  it("exporte un CSV sans colonne de contact", () => {
    const csv = dietsCsv([
      camille,
      { ...camille, guestId: "3", fullName: 'Noah "Nono"; table 2', note: "", allergens: [], diet: "none", recorded: false },
    ]);
    expect(csv.startsWith("\uFEFFNom;Régime;Allergènes;Précision\n")).toBe(true);
    expect(csv).toContain("Camille Martin;Végétarien;Gluten, Lait;Pain sans gluten, yaourt toléré");
    expect(csv).toContain('"Noah ""Nono""; table 2";Non renseigné;;');
    expect(csv.toLowerCase()).not.toContain("e-mail");
    expect(csv.toLowerCase()).not.toContain("téléphone");
    expect(csv.split(";")[0]).toBe("\uFEFFNom");
    expect(dietLabel("halal")).toBe("Halal");
  });
});
