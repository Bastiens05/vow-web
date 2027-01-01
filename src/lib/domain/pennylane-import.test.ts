import { describe, expect, it } from "vitest";
import { facturxXml } from "./facturx";
import { lastPennylaneNumber, nextInvoiceNumberCheck, parsePennylaneCsv } from "./pennylane-import";

describe("pennylane import", () => {
  it("reads a semicolon export and keeps the last number", () => {
    const rows = parsePennylaneCsv("Numéro;Date;Client;Montant;Type\nF-2026-041;12/06/2026;Léa Martin;1200,00;Facture\nD-2026-010;01/06/2026;Léa Martin;1200,00;Devis\n");
    expect(rows).toHaveLength(2);
    expect(lastPennylaneNumber(rows)).toBe(41);
    expect(nextInvoiceNumberCheck({ requested: 42, lastIssued: 3, lastImported: 41 })).toBeNull();
    expect(nextInvoiceNumberCheck({ requested: 44, lastIssued: 3, lastImported: 41 })).toContain("42");
  });

  it("builds a Factur-X CII payload with the VAT exemption", () => {
    const xml = facturxXml({
      numberLabel: "F-2027-042",
      issuedOn: "2027-01-01",
      sellerName: "Studio",
      sellerSiret: "123",
      clientName: "Léa",
      title: "Reportage",
      amountCents: 120000,
      vatExempt: true,
      kind: "facture",
    });
    expect(xml).toContain("F-2027-042");
    expect(xml).toContain("urn:factur-x.eu:1p0:minimum");
    expect(xml).toContain("<ram:CategoryCode>E</ram:CategoryCode>");
  });
});
