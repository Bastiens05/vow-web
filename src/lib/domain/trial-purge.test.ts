import { describe, expect, it } from "vitest";
import {
  purgeEligible,
  purgeJobEnabled,
  purgeMailConfigured,
  purgeWarningsDelivered,
  warningKind,
  type PurgeCandidate,
} from "./trial-purge";

const base: PurgeCandidate = {
  vendorId: "v1",
  userId: "u1",
  role: "vendor",
  trialStartedAt: "2027-01-02T00:00:00.000Z",
  trialEndsAt: "2027-01-16T00:00:00.000Z",
  status: "expired",
  stripeSubscriptionId: null,
  stripeCustomerId: null,
  hadPaidSubscription: false,
  isAdmin: false,
  isInternal: false,
  comped: false,
};

const afterWindow = new Date("2027-02-16T00:00:00.000Z");

describe("purge guards", () => {
  it("autorise un essai commencé après la release, 30 jours après la fin, sans abonnement", () => {
    expect(purgeEligible(base, afterWindow)).toEqual({ ok: true });
  });

  it("ne purge jamais un compte sans trial_started_at", () => {
    expect(purgeEligible({ ...base, trialStartedAt: null }, afterWindow)).toMatchObject({ reason: "missing_trial_started_at" });
  });

  it("ne purge pas un essai commencé avant la release", () => {
    expect(purgeEligible({ ...base, trialStartedAt: "2026-12-01T00:00:00.000Z" }, afterWindow)).toMatchObject({
      reason: "trial_before_release",
    });
  });

  it("ne purge pas un abonnement actif ou passé", () => {
    expect(purgeEligible({ ...base, status: "active" }, afterWindow)).toMatchObject({ reason: "subscription_active" });
    expect(purgeEligible({ ...base, hadPaidSubscription: true }, afterWindow)).toMatchObject({
      reason: "past_or_present_subscription",
    });
    expect(purgeEligible({ ...base, stripeSubscriptionId: "sub_1" }, afterWindow)).toMatchObject({
      reason: "past_or_present_subscription",
    });
  });

  it("ne purge pas un admin ou un compte interne", () => {
    expect(purgeEligible({ ...base, isAdmin: true }, afterWindow)).toMatchObject({ reason: "admin" });
    expect(purgeEligible({ ...base, isInternal: true }, afterWindow)).toMatchObject({ reason: "internal" });
  });

  it("ne purge jamais un compte couple", () => {
    expect(purgeEligible({ ...base, role: "couple" }, afterWindow)).toMatchObject({ reason: "couple_account" });
  });

  it("reste inactif tant que FEATURE_TRIAL_PURGE n'est pas true", () => {
    expect(purgeJobEnabled({})).toBe(false);
    expect(purgeJobEnabled({ FEATURE_TRIAL_PURGE: "false" })).toBe(false);
    expect(purgeJobEnabled({ FEATURE_TRIAL_PURGE: "true" })).toBe(true);
  });

  it("prévoit les avertissements J-7 et J-1 avant suppression", () => {
    expect(warningKind("2027-01-16T00:00:00.000Z", new Date("2027-02-08T00:00:00.000Z"))).toBe("purge_j7");
    expect(warningKind("2027-01-16T00:00:00.000Z", new Date("2027-02-14T00:00:00.000Z"))).toBe("purge_j1");
  });

  it("exige RESEND_API_KEY et EMAIL_FROM avant toute suppression", () => {
    expect(purgeMailConfigured({})).toBe(false);
    expect(purgeMailConfigured({ RESEND_API_KEY: "re_test" })).toBe(false);
    expect(purgeMailConfigured({ EMAIL_FROM: "Ringlink <noreply@example.com>" })).toBe(false);
    expect(purgeMailConfigured({ RESEND_API_KEY: "  ", EMAIL_FROM: "Ringlink <noreply@example.com>" })).toBe(false);
    expect(
      purgeMailConfigured({ RESEND_API_KEY: "re_test", EMAIL_FROM: "Ringlink <noreply@example.com>" }),
    ).toBe(true);
  });

  it("refuse une purge si un avertissement a seulement été journalisé", () => {
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "logged", providerMessageId: null },
        { kind: "purge_j1", status: "sent", providerMessageId: "msg_j1" },
      ]),
    ).toMatchObject({ reason: "purge_j7_not_sent" });
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "sent", providerMessageId: "msg_j7" },
        { kind: "purge_j1", status: "sent", providerMessageId: null },
      ]),
    ).toMatchObject({ reason: "purge_j1_not_sent" });
    expect(purgeWarningsDelivered([{ kind: "purge_j7", status: "sent", providerMessageId: "msg_j7" }])).toMatchObject({
      reason: "purge_j1_not_sent",
    });
  });

  it("autorise la purge seulement si J-7 et J-1 ont un identifiant fournisseur", () => {
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "sent", providerMessageId: "msg_j7" },
        { kind: "purge_j1", status: "sent", providerMessageId: "msg_j1" },
      ]),
    ).toEqual({ ok: true });
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "delivered", providerMessageId: "msg_j7" },
        { kind: "purge_j1", status: "delivered", providerMessageId: "msg_j1" },
      ]),
    ).toEqual({ ok: true });
  });

  it("refuse une purge si un avertissement a rebondi", () => {
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "bounced", providerMessageId: "msg_j7" },
        { kind: "purge_j1", status: "delivered", providerMessageId: "msg_j1" },
      ]),
    ).toMatchObject({ reason: "purge_j7_bounced" });
    expect(
      purgeWarningsDelivered([
        { kind: "purge_j7", status: "delivered", providerMessageId: "msg_j7" },
        { kind: "purge_j1", status: "bounced", providerMessageId: "msg_j1" },
      ]),
    ).toMatchObject({ reason: "purge_j1_bounced" });
  });
});
