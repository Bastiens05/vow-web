import { describe, expect, it } from "vitest";
import { liveWebhookBlocked, paymentsOpenFor, stripeCallsAllowed } from "./stripe";

describe("Stripe hors production", () => {
  it("n'ouvre Stripe qu'avec STRIPE_MODE=test et une clé sk_test_", () => {
    expect(
      stripeCallsAllowed({
        VERCEL_ENV: "preview",
        STRIPE_MODE: "test",
        STRIPE_SECRET_KEY: "sk_test_ok",
      }),
    ).toBe(true);
    expect(
      stripeCallsAllowed({
        VERCEL_ENV: "preview",
        STRIPE_MODE: "live",
        STRIPE_SECRET_KEY: "sk_test_ok",
      }),
    ).toBe(false);
    expect(
      stripeCallsAllowed({
        VERCEL_ENV: "preview",
        STRIPE_MODE: "test",
        STRIPE_SECRET_KEY: "sk_live_nope",
      }),
    ).toBe(false);
    expect(
      stripeCallsAllowed({
        STRIPE_SECRET_KEY: "sk_test_ok",
        NEXT_PUBLIC_STRIPE_ENABLED: "true",
      }),
    ).toBe(false);
  });

  it("garde le paiement fermé sauf drapeau ou liste autorisée", () => {
    const preview = {
      VERCEL_ENV: "preview",
      STRIPE_MODE: "test",
      STRIPE_SECRET_KEY: "sk_test_ok",
    };
    expect(paymentsOpenFor({ email: "client@example.com" }, preview)).toBe(false);
    expect(paymentsOpenFor({ email: "vow-test+1@bastiensellier.com" }, preview)).toBe(true);
    expect(paymentsOpenFor({ email: "admin@example.com", isAdmin: true }, preview)).toBe(true);
    expect(paymentsOpenFor({ email: "client@example.com" }, { ...preview, PAYMENTS_ENABLED: "true" })).toBe(true);
    const productionTest = { ...preview, VERCEL_ENV: "production", PAYMENTS_ENABLED: "true" };
    expect(paymentsOpenFor({ email: "client@example.com" }, productionTest)).toBe(false);
    expect(paymentsOpenFor({ email: "vow-test+1@bastiensellier.com" }, productionTest)).toBe(true);
  });

  it("refuse un événement livemode hors production", () => {
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "preview" })).toBe(true);
    expect(liveWebhookBlocked(true, {})).toBe(true);
    expect(liveWebhookBlocked(false, { VERCEL_ENV: "preview" })).toBe(false);
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "production" })).toBe(false);
  });
});
