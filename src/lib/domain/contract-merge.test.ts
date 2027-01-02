import { describe, expect, it } from "vitest";
import { DEFAULT_CONTRACT_BODY, formatPrestations, mergeContractTemplate } from "./contract-merge";

describe("fusion du contrat", () => {
  it("remplace les champs du couple, de la date, du lieu et des montants", () => {
    const body = mergeContractTemplate(DEFAULT_CONTRACT_BODY, {
      couple: "Inès Martin & Paul Bernard",
      date: "12 juin 2027",
      lieu: "Domaine des Tilleuls",
      prestations: "- Reportage · 1 × 1 800,00 €",
      montant: "1 800,00 €",
      acompte: "540,00 €",
      solde: "1 260,00 €",
      prestataire: "Atelier Lumière",
      devis: "D-2027-001",
      annulation: "Annulation par le couple…",
      retractation: "14 jours",
    });
    expect(body).toContain("Annulation par le couple");
    expect(body).toContain("14 jours");
    expect(body).toContain("Inès Martin & Paul Bernard");
    expect(body).toContain("12 juin 2027");
    expect(body).toContain("Domaine des Tilleuls");
    expect(body).toContain("1 800,00 €");
    expect(body).not.toContain("{{couple}}");
  });

  it("ne reprend que les prestations retenues", () => {
    expect(
      formatPrestations([
        { title: "Reportage", quantity: 1, unitPriceLabel: "1 800 €", lineTotalLabel: "1 800 €", selected: true, optional: false },
        { title: "Album", quantity: 1, unitPriceLabel: "400 €", lineTotalLabel: "400 €", selected: false, optional: true },
      ]),
    ).toBe("- Reportage · 1 × 1 800 €\n  Total de ligne : 1 800 €");
  });

  it("affiche quantité × prix unitaire = total de ligne", () => {
    expect(
      formatPrestations([
        { title: "Heures", quantity: 2, unitPriceLabel: "100,00 €", lineTotalLabel: "200,00 €", selected: true, optional: false },
      ]),
    ).toBe("- Heures · 2 × 100,00 €\n  Total de ligne : 200,00 €");
  });

  it("mentionne la remise de ligne", () => {
    expect(
      formatPrestations([
        {
          title: "Reportage",
          quantity: 1,
          unitPriceLabel: "80,00 €",
          lineTotalLabel: "70,00 €",
          discountLabel: "Remise −10,00 €",
          selected: true,
          optional: false,
        },
      ]),
    ).toContain("Remise −10,00 €");
  });
});
