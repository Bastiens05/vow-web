import { describe, expect, it } from "vitest";
import { renderBillingPdf } from "./billing-pdf";

const seller = {
  legalName: "Camille Martin",
  siret: "12345678901234",
  address: "12 rue des Lilas, Lyon",
  vatExempt: true,
  vatNumber: "",
  vatOnDebit: false,
};

describe("billing pdf", () => {
  it("renders a white quote with validity, deposit schedule and approval block", () => {
    const pdf = new TextDecoder().decode(
      renderBillingPdf({
        kind: "quote",
        numberLabel: "D-2026-001",
        issuedOn: "21 décembre 2026",
        serviceOn: "2027-04-24",
        validUntil: "2027-01-20",
        seller,
        clientName: "Léa & Hugo",
        servicePlace: "Château de la Louvière",
        vatRegime: "micro",
        lines: [{ label: "Reportage photo", qty: 1, unit_ht_cents: 300_000 }],
        depositCents: 75_000,
      }),
    );
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("Times-Roman");
    expect(pdf).toContain("Devis");
    expect(pdf).toContain("Entrepreneur individuel");
    expect(pdf).toContain("Bon pour accord");
    expect(pdf).toContain("diateur");
    expect(pdf).toContain("1 / 1");
    expect(pdf).toContain("750,00");
    expect(pdf).toContain("2 250,00");
    expect(pdf).not.toContain("900,00");
  });

  it("renders an invoice with remaining balance and a credit note that cites the invoice", () => {
    const invoice = new TextDecoder().decode(
      renderBillingPdf({
        kind: "invoice",
        numberLabel: "FA-2026-0001",
        issuedOn: "21 décembre 2026",
        serviceOn: "2027-04-24",
        dueOn: "2027-01-20",
        seller,
        clientName: "Léa & Hugo",
        vatRegime: "micro",
        lines: [{ label: "Reportage photo", qty: 1, unit_ht_cents: 300_000 }],
        depositCents: 90_000,
      }),
    );
    expect(invoice).toContain("FA-2026-0001");
    expect(invoice).toContain("Reste");
    expect(invoice).toContain("293 B");
    expect(invoice).toContain("Nature de l");
    expect(invoice).toContain("Prestation de services");
    const credit = new TextDecoder().decode(
      renderBillingPdf({
        kind: "credit_note",
        numberLabel: "AV-2026-0001",
        issuedOn: "21 décembre 2026",
        seller,
        clientName: "Léa & Hugo",
        vatRegime: "micro",
        lines: [{ label: "Reportage photo", qty: 1, unit_ht_cents: 300_000 }],
        reference: "FA-2026-0001",
      }),
    );
    expect(credit).toContain("AV-2026-0001");
    expect(credit).toContain("FA-2026-0001");
    expect(credit).toContain("Nature de l");
    expect(credit).toContain("Prestation de services");
  });
});
