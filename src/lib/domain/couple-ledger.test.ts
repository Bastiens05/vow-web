import { describe, expect, it } from "vitest";
import { invoiceLooksPaid, ledgerRowsForVendor, vendorUserIdForLedger } from "./couple-ledger";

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
});
