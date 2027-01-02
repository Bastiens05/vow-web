import { describe, expect, it } from "vitest";
import { founderCheckoutEligible, foundersOffer, foundersPriceCents } from "./founders";
import { checkoutDecision } from "./stripe-billing";
import { priceIdFromEnv } from "@/server/stripe";

describe("founders offer", () => {
  it("closes automatically at 20 paying vendors and never invents a seat", () => {
    expect(foundersOffer(0).remaining).toBe(20);
    expect(foundersOffer(19).open).toBe(true);
    expect(foundersOffer(20).open).toBe(false);
    expect(foundersOffer(20).remaining).toBe(0);
    expect(foundersPriceCents(2900, true)).toBe(2030);
    expect(foundersPriceCents(2900, false)).toBe(2900);
  });

  it("applies the forever founders coupon only while seats remain", () => {
    const open = checkoutDecision({
      plan: "pro",
      comped: false,
      status: "expired",
      freeUntil: null,
      testerUntil: null,
      discountPercent: null,
      foundersOpen: true,
      subscribe: true,
      now: new Date("2027-01-01"),
    });
    expect(open.coupon).toBe("ringlink_fondateurs_30");
    const closed = checkoutDecision({
      plan: "pro",
      comped: false,
      status: "expired",
      freeUntil: null,
      testerUntil: null,
      discountPercent: null,
      foundersOpen: false,
      subscribe: true,
      interval: "year",
      now: new Date("2027-01-01"),
    });
    expect(closed.coupon).toBeNull();
    expect(closed.lookupKey).toBe("vow_pro_yearly");
    expect(closed.interval).toBe("year");
    expect(foundersPriceCents(29000, true)).toBe(20300);
    expect(foundersPriceCents(39000, true)).toBe(27300);
    expect(foundersPriceCents(69000, true)).toBe(48300);
  });

  it("ne réapplique jamais la remise fondateurs après une résiliation", () => {
    const again = checkoutDecision({
      plan: "pro",
      comped: false,
      status: "expired",
      freeUntil: null,
      testerUntil: null,
      discountPercent: null,
      foundersOpen: true,
      founderForfeited: true,
      subscribe: true,
      now: new Date("2027-01-01"),
    });
    expect(again.coupon).toBeNull();
    const kept = checkoutDecision({
      plan: "pro",
      comped: false,
      status: "active",
      freeUntil: null,
      testerUntil: null,
      discountPercent: 30,
      foundersOpen: false,
      founderForfeited: true,
      subscribe: true,
      now: new Date("2027-01-01"),
    });
    expect(kept.coupon).toBeNull();
  });

  it("réserve une nouvelle place fondateur aux testeurs", () => {
    expect(founderCheckoutEligible({ betaTester: false, discountPercent: null, seatsOpen: true })).toBe(false);
    expect(founderCheckoutEligible({ betaTester: true, discountPercent: null, seatsOpen: true })).toBe(true);
    expect(founderCheckoutEligible({ betaTester: false, discountPercent: 30, seatsOpen: false })).toBe(true);
    expect(founderCheckoutEligible({ betaTester: true, discountPercent: 30, forfeited: true, seatsOpen: true })).toBe(false);
  });

  it("reads live or test price ids from variables", () => {
    expect(priceIdFromEnv("vow_pro", { STRIPE_PRICE_PRO: "price_live_pro" })).toBe("price_live_pro");
    expect(priceIdFromEnv("vow_studio_yearly", { STRIPE_PRICE_STUDIO_YEARLY: "price_year" })).toBe("price_year");
    expect(priceIdFromEnv("vow_essentiel", {})).toBeNull();
  });
});
