import { describe, expect, it } from "vitest";
import { weddingPaymentSummary } from "./wedding-payments";

describe("paiements de la fiche mariage", () => {
  it("compte l'acompte même si le paiement est enregistré en solde", () => {
    const summary = weddingPaymentSummary({
      quotes: [{ status: "accepted", amount_cents: 240000 }],
      payments: [{ kind: "solde", amount_cents: 72000 }],
      deposits: [{ amount_cents: 72000, status: "pending", due_on: "2027-01-15" }],
    });
    expect(summary.totalCents).toBe(240000);
    expect(summary.paidCents).toBe(72000);
    expect(summary.depositAmountCents).toBe(72000);
    expect(summary.depositPaid).toBe(true);
    expect(summary.remainingCents).toBe(168000);
    expect(summary.balanceDueOn).toBe("2027-01-15");
  });

  it("prend le devis envoyé quand aucun devis n'est accepté", () => {
    const summary = weddingPaymentSummary({
      quotes: [{ status: "sent", amount_cents: 240000 }],
      payments: [],
    });
    expect(summary.totalCents).toBe(240000);
    expect(summary.depositAmountCents).toBe(72000);
    expect(summary.depositPaid).toBe(false);
    expect(summary.remainingCents).toBe(240000);
  });

  it("ignore les factures émises pour le reste et garde la date de solde", () => {
    const summary = weddingPaymentSummary({
      quotes: [{ status: "invoiced", amount_cents: 240000 }],
      payments: [{ kind: "acompte", amount_cents: 72000 }],
      invoices: [
        { title: "Acompte", amount_cents: 72000, status: "paid", due_on: "2027-01-10" },
        { title: "Solde", amount_cents: 168000, status: "sent", due_on: "2027-09-01" },
      ],
    });
    expect(summary.remainingCents).toBe(168000);
    expect(summary.depositPaid).toBe(true);
    expect(summary.balanceDueOn).toBe("2027-09-01");
  });

  it("reste à zéro sans devis ni paiement", () => {
    const summary = weddingPaymentSummary({ quotes: [], payments: [] });
    expect(summary).toMatchObject({
      totalCents: 0,
      paidCents: 0,
      depositAmountCents: 0,
      depositPaid: false,
      remainingCents: 0,
      balanceDueOn: null,
    });
  });
});
