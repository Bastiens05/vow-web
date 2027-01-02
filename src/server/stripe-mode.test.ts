import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { liveWebhookBlocked, paymentsOpenFor, stripeBillingEnabled, stripeCallsAllowed, tarifsPaymentsOpen } from "./stripe";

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

  it("ouvre le paiement sur /tarifs pour un visiteur déconnecté quand le live est activé", () => {
    const live = {
      VERCEL_ENV: "production",
      STRIPE_MODE: "live",
      STRIPE_SECRET_KEY: "sk_live_ok",
      PAYMENTS_ENABLED: "true",
    };
    expect(stripeBillingEnabled(live)).toBe(true);
    expect(tarifsPaymentsOpen(null, live)).toBe(true);
    expect(tarifsPaymentsOpen({ email: "client@example.com" }, live)).toBe(true);
    expect(tarifsPaymentsOpen(null, { ...live, PAYMENTS_ENABLED: "false" })).toBe(false);
    expect(tarifsPaymentsOpen(null, { ...live, STRIPE_MODE: "test", STRIPE_SECRET_KEY: "sk_test_ok" })).toBe(false);
    const page = readFileSync("src/app/(chrome)/tarifs/page.tsx", "utf8");
    const invitation = readFileSync("src/app/(chrome)/invitation/[token]/page.tsx", "utf8");
    expect(invitation).toContain("/connexion?next=");
    expect(invitation).toContain("preview.status === \"accepted\"");
    expect(page).toContain("tarifsPaymentsOpen");
    expect(page).toContain("vendorSignupHref");
    expect(page).toContain('export const dynamic = "force-dynamic"');
    expect(page).toContain("await connection()");
    expect(page).not.toContain("revalidate = 300");
    expect(page).not.toContain("Boolean(session && paymentsOpenFor");
  });

  it("refuse un événement livemode hors production", () => {
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "preview" })).toBe(true);
    expect(liveWebhookBlocked(true, {})).toBe(true);
    expect(liveWebhookBlocked(false, { VERCEL_ENV: "preview" })).toBe(false);
    expect(liveWebhookBlocked(true, { VERCEL_ENV: "production" })).toBe(false);
  });
});
