import { describe, expect, it } from "vitest";
import { stripeInvoicesFromList } from "./stripe-invoices";

describe("factures Stripe", () => {
  it("garde le lien PDF", () => {
    const rows = stripeInvoicesFromList({
      data: [
        {
          id: "in_1",
          number: "RL-1",
          created: 1800000000,
          amount_paid: 27300,
          status: "paid",
          invoice_pdf: "https://pay.stripe.com/invoice/pdf",
        },
      ],
    });
    expect(rows).toEqual([
      {
        id: "in_1",
        number: "RL-1",
        created: new Date(1800000000 * 1000).toISOString(),
        amountCents: 27300,
        status: "paid",
        pdfUrl: "https://pay.stripe.com/invoice/pdf",
      },
    ]);
  });
});
