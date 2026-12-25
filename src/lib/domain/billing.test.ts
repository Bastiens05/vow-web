import { describe, expect, it } from "vitest";
import { createSubscriptionCheckout } from "@/server/stripe";
import { PLAN_CENTS, effectiveTrialEnd, subscriptionGate, vendorAccess, writableWeddingIds } from "./billing";

const now = new Date("2026-11-11T12:00:00.000Z");
const past = "2026-11-01T12:00:00.000Z";

describe("vendorAccess", () => {
  it("never gates a couple", () => {
    const decision = vendorAccess({
      role: "couple",
      isAdmin: false,
      status: "expired",
      trialEndsAt: past,
      testerUntil: past,
      now,
    });
    expect(decision.allowed).toBe(true);
    expect(decision.reason).toBe("couple");
  });

  it("never gates an admin, even after the trial", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: true,
      status: "expired",
      trialEndsAt: past,
      testerUntil: null,
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "admin" });
  });

  it("uses the stored trial end, even when the account was created later", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "trialing",
      trialEndsAt: past,
      testerUntil: null,
      createdAt: "2026-11-04T12:00:00.000Z",
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "gratuit", daysLeft: 0, weddingLimit: 1 });
  });

  it("stretches the old seven-day default to fourteen days", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "trialing",
      trialEndsAt: "2026-11-11T12:00:00.000Z",
      testerUntil: null,
      createdAt: "2026-11-04T12:00:00.000Z",
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "trial", daysLeft: 7, weddingLimit: null });
    expect(effectiveTrialEnd("2026-11-11T12:00:00.000Z", "2026-11-04T12:00:00.000Z")).toBe("2026-11-18T12:00:00.000Z");
  });

  it("counts fourteen days from creation only when no end date is stored", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "trialing",
      trialEndsAt: null,
      testerUntil: null,
      createdAt: "2026-11-04T12:00:00.000Z",
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "trial", daysLeft: 7, weddingLimit: null });
  });

  it("applies the free plan once the trial is over", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "trialing",
      trialEndsAt: past,
      testerUntil: null,
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "gratuit", weddingLimit: 1 });
  });

  it("keeps a complimentary vendor on Pro without a banner limit", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "expired",
      trialEndsAt: past,
      testerUntil: null,
      complimentary: true,
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "complimentary", weddingLimit: null });
  });

  it("keeps a tester with no end date", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "tester",
      trialEndsAt: past,
      testerUntil: null,
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "tester" });
  });

  it("ramène un testeur expiré sur Gratuit", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "tester",
      trialEndsAt: past,
      testerUntil: past,
      now,
    });
    expect(decision).toMatchObject({ allowed: true, reason: "gratuit", weddingLimit: 1 });
  });

  it("keeps an active subscription", () => {
    const decision = vendorAccess({
      role: "vendor",
      isAdmin: false,
      status: "active",
      trialEndsAt: past,
      testerUntil: null,
      now,
    });
    expect(decision.reason).toBe("active");
  });

  it("prices Pro at 19 €/mois", () => {
    expect(PLAN_CENTS).toBe(1900);
  });
});

describe("writableWeddingIds", () => {
  it("compte tous les mariages créés et laisse un mariage terminé en lecture seule", () => {
    const ids = writableWeddingIds(
      [
        { id: "past", weddingDate: "2026-01-01", isDemo: false },
        { id: "soon", weddingDate: "2026-12-20", isDemo: false },
        { id: "later", weddingDate: "2027-06-01", isDemo: false },
        { id: "demo", weddingDate: "2026-12-01", isDemo: true },
      ],
      1,
      "2026-12-06",
    );
    expect([...(ids ?? [])]).toEqual([]);
    expect([
      ...(writableWeddingIds([{ id: "only", weddingDate: "2026-12-20", isDemo: false }], 1, "2026-12-06") ?? []),
    ]).toEqual(["only"]);
    expect([
      ...(writableWeddingIds([{ id: "done", weddingDate: "2026-01-01", isDemo: false }], 1, "2026-12-06") ?? []),
    ]).toEqual([]);
    expect(writableWeddingIds([], null, "2026-12-06")).toBeNull();
  });
});

describe("subscriptionGate", () => {
  it("sends the app to the subscription page and leaves the offer itself open", () => {
    expect(subscriptionGate("/espace")).toBe(true);
    expect(subscriptionGate("/mariage/abc")).toBe(true);
    expect(subscriptionGate("/abonnement")).toBe(false);
    expect(subscriptionGate("/reglages")).toBe(false);
    expect(subscriptionGate("/coffre-fort")).toBe(false);
    expect(subscriptionGate("/")).toBe(false);
    expect(subscriptionGate("/ringlink")).toBe(false);
    expect(subscriptionGate("/tarifs")).toBe(false);
    expect(subscriptionGate("/invitation/abc")).toBe(false);
  });
});

describe("Stripe", () => {
  it("does not open a checkout while the flag is off", async () => {
    const enabled = process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    const secret = process.env.STRIPE_SECRET_KEY;
    delete process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    delete process.env.STRIPE_SECRET_KEY;
    const result = await createSubscriptionCheckout({
      email: "prestataire@vow.test",
      successUrl: "http://127.0.0.1:3000/abonnement",
      cancelUrl: "http://127.0.0.1:3000/abonnement",
    });
    expect(result.url).toBeNull();
    if (enabled) process.env.NEXT_PUBLIC_STRIPE_ENABLED = enabled;
    if (secret) process.env.STRIPE_SECRET_KEY = secret;
  });
});
