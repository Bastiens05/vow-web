import { describe, expect, it } from "vitest";
import { billingTotals, legalDocumentLines, sirenError } from "./legal-billing";

describe("legal billing", () => {
  it("deducts the deposit from the remaining balance of an invoice", () => {
    const totals = billingTotals({
      lines: [{ label: "Reportage", qty: 1, unit_ht_cents: 300_000 }],
      vatRegime: "micro",
      depositCents: 90_000,
      kind: "invoice",
    });
    expect(totals.ttc).toBe(300_000);
    expect(totals.due).toBe(210_000);
  });

  it("never shows a remaining balance on a credit note", () => {
    const totals = billingTotals({
      lines: [{ label: "Reportage", qty: 1, unit_ht_cents: 300_000 }],
      vatRegime: "standard",
      depositCents: 90_000,
      kind: "credit_note",
    });
    expect(totals.vat).toBe(60_000);
    expect(totals.due).toBe(0);
    expect(totals.deposit).toBe(0);
  });

  it("accepts an empty client SIREN and rejects a short one", () => {
    expect(sirenError("")).toBeNull();
    expect(sirenError("123 456 789")).toBeNull();
    expect(sirenError("123")).toMatch(/9 chiffres/);
  });

  it("prints the due date, the operation nature and the 40 euro indemnity on an invoice", () => {
    const lines = legalDocumentLines({
      kind: "invoice",
      status: "issued",
      numberLabel: "FA-2026-0001",
      issuedOn: "20 décembre 2026",
      dueOn: "2027-01-19",
      seller: { legalName: "Studio", siret: "12345678901234", address: "Lyon", vatExempt: true, vatNumber: "", vatOnDebit: false },
      clientName: "Zoé & Yann",
      clientSiren: "",
      nature: "Prestation de services",
      vatRegime: "micro",
      vatOnDebit: false,
      lines: [{ label: "Reportage", qty: 1, unit_ht_cents: 300_000 }],
      depositCents: 90_000,
    });
    const text = lines.join("\n");
    expect(text).toContain("Nature de l'opération : Prestation de services");
    expect(text).toContain("Échéance : 19 janvier 2027");
    expect(text).toContain("Reste à payer");
    expect(text).toContain("40 €");
    expect(text).not.toContain("à déduire");
  });

  it("prints the VAT number on a standard invoice", () => {
    const lines = legalDocumentLines({
      kind: "invoice",
      status: "issued",
      numberLabel: "FA-2026-0002",
      issuedOn: "20 décembre 2026",
      dueOn: "2027-01-19",
      seller: { legalName: "Studio", siret: "12345678901234", address: "Lyon", vatExempt: false, vatNumber: "FR12345678901", vatOnDebit: false },
      clientName: "Zoé & Yann",
      clientSiren: "",
      nature: "Prestation de services",
      vatRegime: "standard",
      vatOnDebit: false,
      lines: [{ label: "Reportage", qty: 1, unit_ht_cents: 300_000 }],
      depositCents: 0,
    });
    expect(lines.join("\n")).toContain("N° TVA : FR12345678901");
  });

  it("omits due date, remaining balance and late penalties on a credit note", () => {
    const lines = legalDocumentLines({
      kind: "credit_note",
      status: "issued",
      numberLabel: "AV-2026-0001",
      issuedOn: "20 décembre 2026",
      dueOn: null,
      seller: { legalName: "Studio", siret: "12345678901234", address: "Lyon", vatExempt: true, vatNumber: "", vatOnDebit: false },
      clientName: "Zoé & Yann",
      clientSiren: "",
      nature: "Prestation de services",
      vatRegime: "micro",
      vatOnDebit: false,
      lines: [{ label: "Reportage", qty: 1, unit_ht_cents: 300_000 }],
      depositCents: 90_000,
      reference: "FA-2026-0001",
    });
    const text = lines.join("\n");
    expect(text).toContain("Émis");
    expect(text).toContain("à déduire");
    expect(text).not.toContain("Échéance");
    expect(text).not.toContain("Reste à payer");
    expect(text).not.toContain("40 €");
  });
});
