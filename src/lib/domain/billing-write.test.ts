import { describe, expect, it } from "vitest";
import { stripMissingBillingColumns } from "./billing-write";

describe("écriture vendor_billing", () => {
  it("retire seulement billing_interval et conserve current_period_end", () => {
    const rest = stripMissingBillingColumns(
      {
        plan: "pro",
        billing_interval: "year",
        current_period_end: "2028-01-02T00:00:00.000Z",
        cancel_at: null,
      },
      "Could not find the 'billing_interval' column of 'vendor_billing' in the schema cache",
    );
    expect(rest).toEqual({
      plan: "pro",
      current_period_end: "2028-01-02T00:00:00.000Z",
      cancel_at: null,
    });
  });

  it("ne touche pas une erreur sans colonne optionnelle", () => {
    expect(stripMissingBillingColumns({ plan: "pro" }, "permission denied")).toBeNull();
  });
});
