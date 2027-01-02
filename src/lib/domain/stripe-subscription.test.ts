import { describe, expect, it } from "vitest";
import { snapshotFromSubscription, subscriptionAmountCents, subscriptionPeriodEndIso } from "./stripe-subscription";
import { stripMissingBillingColumns } from "./billing-write";

const yearlyFounder = {
  id: "sub_year",
  status: "active",
  current_period_end: 1830384000,
  discounts: [{ coupon: { id: "ringlink_fondateurs_30", percent_off: 30 } }],
  items: {
    data: [
      {
        current_period_end: 1830384000,
        price: { lookup_key: "vow_pro_yearly", unit_amount: 39000, recurring: { interval: "year" } },
      },
    ],
  },
};

describe("instantané d'abonnement Stripe", () => {
  it("lit l'échéance annuelle sur l'item et le tarif fondateur 273 €", () => {
    const snapshot = snapshotFromSubscription(yearlyFounder);
    expect(snapshot.interval).toBe("year");
    expect(snapshot.plan).toBe("pro");
    expect(snapshot.amountCents).toBe(27300);
    expect(snapshot.currentPeriodEnd).toBe(new Date(1830384000 * 1000).toISOString());
    expect(snapshot.foundersCoupon).toBe(true);
  });

  it("remplace l'échéance annuelle par la nouvelle échéance mensuelle", () => {
    const monthly = {
      id: "sub_year",
      status: "active",
      items: {
        data: [
          {
            current_period_end: 1801526400,
            price: { lookup_key: "vow_pro", unit_amount: 3900, recurring: { interval: "month" } },
          },
        ],
      },
      discounts: [{ coupon: { id: "ringlink_fondateurs_30", percent_off: 30 } }],
    };
    expect(subscriptionPeriodEndIso(yearlyFounder)).toBe(new Date(1830384000 * 1000).toISOString());
    const snapshot = snapshotFromSubscription(monthly);
    expect(snapshot.interval).toBe("month");
    expect(snapshot.currentPeriodEnd).toBe(new Date(1801526400 * 1000).toISOString());
    expect(subscriptionAmountCents(monthly)).toBe(2730);
  });

  it("une colonne billing_interval absente ne bloque pas l'échéance", () => {
    const rest = stripMissingBillingColumns(
      { current_period_end: "2027-02-02T00:00:00.000Z", billing_interval: "month" },
      "column vendor_billing.billing_interval does not exist",
    );
    expect(rest?.current_period_end).toBe("2027-02-02T00:00:00.000Z");
    expect(rest && "billing_interval" in rest).toBe(false);
  });
});
