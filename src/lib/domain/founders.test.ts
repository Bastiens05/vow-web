import { describe, expect, it } from "vitest";
import {
  claimFounderSeat,
  founderCheckoutEligible,
  checkoutGetsFoundersCoupon,
  founderDiscountLostAfterUnpaid,
  founderPlacesTaken,
  foundersOffer,
  foundersPlacesLabel,
  foundersPriceCents,
  releaseFounderSeat,
  type FounderSeat,
} from "./founders";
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


  it("passe de 19 à 20 puis refuse le 21e paiement", () => {
    let seats: FounderSeat[] = Array.from({ length: 19 }, (_, index) => ({ vendorId: `v${index}` }));
    expect(foundersOffer(founderPlacesTaken(seats)).remaining).toBe(1);
    expect(foundersPlacesLabel(1)).toBe("Plus que 1 place fondateurs");
    const twentieth = claimFounderSeat(seats, "v19");
    expect(twentieth.claimed).toBe(true);
    seats = twentieth.seats;
    expect(founderPlacesTaken(seats)).toBe(20);
    expect(foundersOffer(20).open).toBe(false);
    expect(foundersPlacesLabel(0)).toBeNull();
    expect(foundersPriceCents(3900, false)).toBe(3900);
    const twentyFirst = claimFounderSeat(seats, "v20");
    expect(twentyFirst.claimed).toBe(false);
    expect(founderPlacesTaken(twentyFirst.seats)).toBe(20);
    expect(checkoutGetsFoundersCoupon({ foundersOpen: false, alreadyFounder: false, forfeited: false })).toBe(false);
    expect(checkoutDecision({
      plan: "studio",
      comped: false,
      status: "tester",
      freeUntil: null,
      testerUntil: "2027-04-02T00:00:00.000Z",
      discountPercent: null,
      foundersOpen: false,
      subscribe: true,
      now: new Date("2027-01-02"),
    }).coupon).toBeNull();
  });

  it("sérialise deux paiements simultanés sur la 20e place", () => {
    const seats: FounderSeat[] = Array.from({ length: 19 }, (_, index) => ({ vendorId: `v${index}` }));
    const first = claimFounderSeat(seats, "race-a");
    const second = claimFounderSeat(first.seats, "race-b");
    expect(first.claimed).toBe(true);
    expect(second.claimed).toBe(false);
    expect(founderPlacesTaken(second.seats)).toBe(20);
    const again = claimFounderSeat(first.seats, "race-a");
    expect(again.claimed).toBe(true);
    expect(founderPlacesTaken(again.seats)).toBe(20);
  });

  it("conserve une place déjà prise et la perd après 30 jours d'impayé", () => {
    const held = claimFounderSeat([{ vendorId: "founder" }], "founder");
    expect(held.claimed).toBe(true);
    expect(checkoutGetsFoundersCoupon({ foundersOpen: false, alreadyFounder: true, forfeited: false })).toBe(true);
    expect(founderDiscountLostAfterUnpaid("2026-12-01T00:00:00.000Z", new Date("2026-12-31T00:00:00.000Z"))).toBe(true);
    expect(founderDiscountLostAfterUnpaid("2026-12-10T00:00:00.000Z", new Date("2026-12-31T00:00:00.000Z"))).toBe(false);
    const released = releaseFounderSeat(held.seats, "founder", "2027-01-02T00:00:00.000Z");
    expect(founderPlacesTaken(released)).toBe(0);
  });

  it("reads live or test price ids from variables", () => {
    expect(priceIdFromEnv("vow_pro", { STRIPE_PRICE_PRO: "price_live_pro" })).toBe("price_live_pro");
    expect(priceIdFromEnv("vow_studio_yearly", { STRIPE_PRICE_STUDIO_YEARLY: "price_year" })).toBe("price_year");
    expect(priceIdFromEnv("vow_essentiel", {})).toBeNull();
  });
});
