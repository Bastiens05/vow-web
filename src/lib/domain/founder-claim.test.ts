import { describe, expect, it } from "vitest";
import { shouldClaimFounderSeat } from "./founder-claim";

describe("place fondateur", () => {
  it("attend le statut actif, puis reste idempotente", () => {
    expect(shouldClaimFounderSeat({ status: "trialing", betaTester: true, foundersCoupon: true })).toBe(false);
    expect(shouldClaimFounderSeat({ status: "active", betaTester: true })).toBe(true);
    expect(shouldClaimFounderSeat({ status: "active", discountPercent: 30 })).toBe(true);
    expect(shouldClaimFounderSeat({ status: "active", foundersCoupon: true })).toBe(true);
    expect(shouldClaimFounderSeat({ status: "active", betaTester: true, forfeited: true })).toBe(false);
  });
});
