import { describe, expect, it } from "vitest";
import {
  LATE_PENALTY_MENTION,
  VAT_EXEMPT_MENTION,
  allocateInvoiceNumber,
  assertInvoiceImmutable,
  financeSnapshot,
  invoiceDocumentLines,
  invoiceSequenceHasGap,
  invoiceSettled,
  nextDocumentSequence,
  coupleInvoiceDisplayCents,
  invoiceDueCents,
  invoiceScheduleDueCents,
  paidDepositCents,
  remainingCents,
} from "@/lib/domain/finance";

const issued = {
  number: 3,
  amountCents: 240000,
  title: "Reportage",
  sellerSiret: "12345678901234",
  clientName: "Camille Martin & Ada Bernard",
  vatExempt: true,
  paymentTerms: "Paiement à réception",
};

describe("invoice numbers", () => {
  it("starts at 1 and continues without gaps or reuse", () => {
    expect(allocateInvoiceNumber(0)).toBe(1);
    const seen = new Set<number>();
    let last = 0;
    for (let step = 0; step < 4; step += 1) {
      const number = allocateInvoiceNumber(last);
      expect(number).toBe(last + 1);
      expect(seen.has(number)).toBe(false);
      seen.add(number);
      last = number;
    }
    expect([...seen]).toEqual([1, 2, 3, 4]);
  });

  it("does not backfill a hole", () => {
    expect(invoiceSequenceHasGap([1, 2, 4])).toBe(true);
    expect(invoiceSequenceHasGap([1, 2, 3])).toBe(false);
    expect(invoiceSequenceHasGap([])).toBe(false);
    expect(allocateInvoiceNumber(4)).toBe(5);
  });

  it("rejects a change to an issued invoice", () => {
    expect(() => assertInvoiceImmutable(issued, issued)).not.toThrow();
    expect(() => assertInvoiceImmutable(issued, { ...issued, number: 4 })).toThrow(/Facture déjà émise/);
    expect(() => assertInvoiceImmutable(issued, { ...issued, amountCents: 100 })).toThrow(/Facture déjà émise/);
    expect(() => assertInvoiceImmutable(issued, { ...issued, sellerSiret: "99999999999999" })).toThrow(
      /Facture déjà émise/,
    );
    expect(() => assertInvoiceImmutable(issued, { ...issued, vatExempt: false })).toThrow(/Facture déjà émise/);
  });
});

describe("finance totals", () => {
  it("keeps pending quotes, deposits, settled invoices and this year's payments apart", () => {
    const snapshot = financeSnapshot({
      year: "2026",
      quotes: [
        { status: "draft", amountCents: 100 },
        { status: "sent", amountCents: 150000 },
        { status: "sent", amountCents: 50000 },
        { status: "accepted", amountCents: 80000 },
        { status: "invoiced", amountCents: 240000 },
      ],
      invoices: [
        { status: "paid", amountCents: 240000 },
        { status: "pending", amountCents: 90000 },
      ],
      payments: [
        { kind: "acompte", amountCents: 40000, paidOn: "2026-02-01" },
        { kind: "solde", amountCents: 200000, paidOn: "2026-06-12" },
        { kind: "acompte", amountCents: 10000, paidOn: "2025-11-02" },
      ],
    });
    expect(snapshot.pendingQuotesCents).toBe(200000);
    expect(snapshot.depositsCollectedCents).toBe(50000);
    expect(snapshot.settledInvoicesCents).toBe(240000);
    expect(snapshot.collectedThisYearCents).toBe(240000);
  });

  it("keeps an already paid invoice in this year until a payment is recorded", () => {
    const snapshot = financeSnapshot({
      year: "2026",
      quotes: [],
      invoices: [
        { status: "paid", amountCents: 80000, createdOn: "2026-04-02", paymentCents: 0 },
        { status: "paid", amountCents: 50000, createdOn: "2025-04-02", paymentCents: 0 },
        { status: "paid", amountCents: 20000, createdOn: "2026-05-01", paymentCents: 20000 },
      ],
      payments: [{ kind: "solde", amountCents: 20000, paidOn: "2026-05-01" }],
    });
    expect(snapshot.collectedThisYearCents).toBe(100000);
    expect(snapshot.settledInvoicesCents).toBe(150000);
  });

  it("counts a recorded payment even when the invoice row is older", () => {
    const snapshot = financeSnapshot({
      year: "2026",
      quotes: [],
      invoices: [{ status: "paid", amountCents: 100000 }],
      payments: [{ kind: "solde", amountCents: 100000, paidOn: "2026-01-03" }],
    });
    expect(snapshot.collectedThisYearCents).toBe(100000);
    expect(snapshot.settledInvoicesCents).toBe(100000);
    expect(snapshot.depositsCollectedCents).toBe(0);
  });
});

describe("invoice balance and pdf", () => {
  it("shows the remaining balance and the acquittée mark when paid", () => {
    expect(remainingCents(100000, 40000)).toBe(60000);
    expect(remainingCents(100000, 100000)).toBe(0);
    expect(invoiceSettled(100000, 100000)).toBe(true);
    expect(invoiceSettled(100000, 40000)).toBe(false);

    const lines = invoiceDocumentLines({
      numberLabel: "F-2026-003",
      issuedOn: "13 novembre 2026",
      sellerName: "Studio Bastien",
      sellerSiret: "12345678901234",
      sellerAddress: "12 rue des Lilas, Lyon",
      clientName: "Camille Martin & Ada Bernard",
      title: "Reportage",
      amountLabel: "2 400,00 €",
      vatExempt: true,
      paymentTerms: "Paiement à réception",
      payments: [{ label: "13 novembre 2026 · Solde · Virement · 2 400,00 €" }],
      remainingLabel: "0,00 €",
      settled: true,
    });
    const text = lines.join("\n");
    expect(text).toContain("SIRET : 12345678901234");
    expect(text).toContain("Camille Martin & Ada Bernard");
    expect(text).toContain(VAT_EXEMPT_MENTION);
    expect(text).toContain(LATE_PENALTY_MENTION);
    expect(text).toContain("ACQUITTÉE");
    expect(text).toContain("Reste à payer : 0,00 €");
  });

  it("mentions 20 % VAT when the vendor is not exempt", () => {
    const lines = invoiceDocumentLines({
      numberLabel: "F-2026-004",
      issuedOn: "13 novembre 2026",
      sellerName: "Studio Bastien",
      sellerSiret: "12345678901234",
      sellerAddress: "Lyon",
      clientName: "Camille",
      title: "Reportage",
      amountLabel: "1 200,00 €",
      vatExempt: false,
      paymentTerms: "Paiement à réception",
      payments: [],
      remainingLabel: "1 200,00 €",
      settled: false,
    });
    expect(lines).toContain("TVA 20 % incluse");
    expect(lines).toContain("En attente");
    expect(lines).not.toContain("ACQUITTÉE");
  });

  it("deducts a deposit only after it is paid", () => {
    const unpaid = paidDepositCents({
      depositAmountCents: 72000,
      depositStatus: "sent",
      depositPaymentsCents: 0,
      recordedOnDocumentCents: 0,
    });
    expect(unpaid).toBe(0);
    expect(remainingCents(240000, unpaid)).toBe(240000);
    expect(
      paidDepositCents({
        depositAmountCents: 72000,
        depositStatus: "paid",
        depositPaymentsCents: 0,
        recordedOnDocumentCents: 0,
      }),
    ).toBe(72000);
    expect(
      paidDepositCents({
        depositAmountCents: 72000,
        depositStatus: "sent",
        depositPaymentsCents: 72000,
        recordedOnDocumentCents: 0,
      }),
    ).toBe(72000);
    expect(
      paidDepositCents({
        depositAmountCents: 72000,
        depositStatus: "sent",
        depositPaymentsCents: 0,
        recordedOnDocumentCents: 72000,
      }),
    ).toBe(0);
    expect(
      paidDepositCents({
        depositAmountCents: 72000,
        depositStatus: "paid",
        depositPaymentsCents: 0,
        recordedOnDocumentCents: 72000,
      }),
    ).toBe(72000);
    expect(
      invoiceDueCents({
        invoiceAmountCents: 240000,
        invoicePaidCents: 0,
        acompteRecordedOnInvoice: false,
        depositAmountCents: 72000,
        depositStatus: "paid",
        depositPaymentsCents: 72000,
        recordedOnDocumentCents: 0,
      }),
    ).toBe(168000);
    expect(
      invoiceDueCents({
        invoiceAmountCents: 240000,
        invoicePaidCents: 0,
        acompteRecordedOnInvoice: false,
        depositAmountCents: 72000,
        depositStatus: "sent",
        depositPaymentsCents: 0,
        recordedOnDocumentCents: 0,
      }),
    ).toBe(240000);
    expect(nextDocumentSequence([1, 3, 2])).toBe(4);
    expect(nextDocumentSequence([])).toBe(1);
  });

  it("shows 1 680 € still due on the final invoice after a 720 € deposit", () => {
    const invoices = [
      {
        id: "acompte",
        wedding_id: "w1",
        quote_id: "q1",
        amount_cents: 72000,
        title: "Acompte · Reportage",
        status: "paid",
      },
      {
        id: "facture",
        wedding_id: "w1",
        quote_id: "q1",
        amount_cents: 240000,
        title: "Reportage",
        status: "pending",
      },
    ];
    expect(invoiceScheduleDueCents(invoices[1]!, invoices, [{ invoice_id: "acompte", amount_cents: 72000 }])).toBe(168000);
    expect(invoiceScheduleDueCents(invoices[0]!, invoices, [{ invoice_id: "acompte", amount_cents: 72000 }])).toBe(0);
  });

  it("shows the couple 1 680 € still due on the unpaid final invoice", () => {
    const invoices = [
      {
        id: "acompte",
        wedding_id: "w1",
        quote_id: "q1",
        amount_cents: 72000,
        title: "Acompte · Reportage",
        status: "paid",
      },
      {
        id: "facture",
        wedding_id: "w1",
        quote_id: "q1",
        amount_cents: 240000,
        title: "Reportage",
        status: "pending",
      },
    ];
    const payments = [{ invoice_id: "acompte", amount_cents: 72000 }];
    expect(coupleInvoiceDisplayCents(invoices[1]!, invoices, payments)).toBe(168000);
    expect(coupleInvoiceDisplayCents(invoices[0]!, invoices, payments)).toBe(72000);
  });
});
