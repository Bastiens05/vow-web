import { describe, expect, it } from "vitest";
import {
  coupleBudgetPaymentLabel,
  invoiceLooksPaid,
  ledgerRowsForVendor,
  photographerFilePaymentSummary,
  vendorPaymentProgress,
  vendorUserIdForLedger,
  weddingLedgerPaidCents,
  weddingLedgerTotalCents,
} from "./couple-ledger";

describe("acompte côté couple", () => {
  it("retrouve les factures du mariage même sans vitrine publiée", () => {
    const invoices = [
      { id: "i1", vendor_id: "profile-1", title: "Acompte · Reportage", amount_cents: 72000, status: "paid", seller_name: "Atelier Lumière" },
    ];
    expect(
      ledgerRowsForVendor(invoices, { vendorProfileId: null, businessName: "Atelier Lumière", vendorCount: 1 }),
    ).toHaveLength(1);
  });

  it("compte un acompte payé dans le budget sans lire vendor_profiles", () => {
    expect(
      vendorUserIdForLedger({
        vendorProfileId: "profile-1",
        sellerName: "Atelier Lumière",
        profiles: [],
        vendors: [{ user_id: "user-1", business_name: "Atelier Lumière" }],
      }),
    ).toBe("user-1");
    expect(invoiceLooksPaid({ id: "i1", amount_cents: 72000, status: "paid" }, [])).toBe(true);
    expect(invoiceLooksPaid({ id: "i1", amount_cents: 72000, status: "pending" }, [{ invoice_id: "i1", amount_cents: 72000 }])).toBe(true);
  });

  it("n'affiche Payé qu'une fois le total réglé", () => {
    expect(vendorPaymentProgress(72000, 240000)).toBe("partial");
    expect(vendorPaymentProgress(240000, 240000)).toBe("paid");
    expect(coupleBudgetPaymentLabel({ paidCents: 72000, totalCents: 240000, markedPaid: true })).toBe("Acompte payé");
    expect(coupleBudgetPaymentLabel({ paidCents: 240000, totalCents: 240000, markedPaid: false })).toBe("Payé");
    expect(coupleBudgetPaymentLabel({ paidCents: 0, totalCents: 240000, markedPaid: false })).toBe("Reste");
    expect(
      photographerFilePaymentSummary({ paidCents: 72000, totalCents: 240000, hasUnpaidInvoice: false }),
    ).toBe("Acompte payé.");
    expect(
      photographerFilePaymentSummary({ paidCents: 240000, totalCents: 240000, hasUnpaidInvoice: false }),
    ).toBe("Facture payée.");
    expect(
      photographerFilePaymentSummary({ paidCents: 0, totalCents: 240000, hasUnpaidInvoice: true }),
    ).toBe("Facture en attente de paiement.");
  });

  it("compare l'acompte payé au montant du devis, pas à la seule facture d'acompte", () => {
    const quotes = [{ status: "invoiced", amount_cents: 240000 }];
    const invoices = [{ id: "i1", title: "Acompte · Reportage", amount_cents: 72000, status: "paid" }];
    expect(weddingLedgerTotalCents(quotes, invoices)).toBe(240000);
    expect(weddingLedgerPaidCents(invoices, [])).toBe(72000);
    expect(vendorPaymentProgress(weddingLedgerPaidCents(invoices, []), weddingLedgerTotalCents(quotes, invoices))).toBe("partial");
  });
});
