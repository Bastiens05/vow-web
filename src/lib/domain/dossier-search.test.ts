import { describe, expect, it } from "vitest";
import { dossierMatchesQuery, dossierSearchHaystack } from "./dossier-search";

describe("recherche des dossiers", () => {
  const haystack = dossierSearchHaystack({
    partnerOne: "Lina",
    partnerTwo: "Tom",
    partnerOneLast: "Martin",
    partnerTwoLast: "Bernard",
    invoices: [{ title: "Reportage", number: 2, createdAt: "2027-01-01T00:00:00Z", amountCents: 240000 }],
  });

  it("trouve un prénom, un nom et un numéro de facture", () => {
    expect(dossierMatchesQuery(haystack, "Lina")).toBe(true);
    expect(dossierMatchesQuery(haystack, "Martin")).toBe(true);
    expect(dossierMatchesQuery(haystack, "F-2027-002")).toBe(true);
  });

  it("ne renvoie rien pour un terme absent", () => {
    expect(dossierMatchesQuery(haystack, "introuvable-xyz")).toBe(false);
  });
});
