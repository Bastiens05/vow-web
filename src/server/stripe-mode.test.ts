import { describe, expect, it } from "vitest";
import { liveWebhookBlocked, stripeCallsAllowed } from "./stripe";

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

  it("refuse un événement livemode hors production", () => {
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "preview" })).toBe(true);
    expect(liveWebhookBlocked(true, {})).toBe(true);
    expect(liveWebhookBlocked(false, { VERCEL_ENV: "preview" })).toBe(false);
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "production" })).toBe(false);
  });
});
