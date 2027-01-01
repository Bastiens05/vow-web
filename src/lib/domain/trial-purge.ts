import { READONLY_DAYS, trialPurgeEnabled } from "./trial-lifecycle";

/** Date de mise en production de la règle. Un essai commencé avant n'est jamais purgé. */
export const TRIAL_PURGE_RELEASE_AT = "2027-01-01T00:00:00.000Z";

export type PurgeCandidate = {
  vendorId: string;
  userId: string;
  role: "vendor" | "couple" | string;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  status: string | null;
  stripeSubscriptionId: string | null;
  stripeCustomerId: string | null;
  hadPaidSubscription: boolean;
  isAdmin: boolean;
  isInternal: boolean;
  comped: boolean;
};

export type PurgeDecision =
  | { ok: true }
  | { ok: false; reason: string };

export function purgeEligible(candidate: PurgeCandidate, now = new Date(), releaseAt = TRIAL_PURGE_RELEASE_AT): PurgeDecision {
  if (candidate.role !== "vendor") return { ok: false, reason: "couple_account" };
  if (!candidate.trialStartedAt) return { ok: false, reason: "missing_trial_started_at" };
  if (new Date(candidate.trialStartedAt).getTime() < new Date(releaseAt).getTime()) {
    return { ok: false, reason: "trial_before_release" };
  }
  if (candidate.isAdmin) return { ok: false, reason: "admin" };
  if (candidate.isInternal) return { ok: false, reason: "internal" };
  if (candidate.comped) return { ok: false, reason: "comped" };
  if (candidate.status === "active" || candidate.status === "tester") return { ok: false, reason: "subscription_active" };
  if (candidate.hadPaidSubscription || candidate.stripeSubscriptionId) return { ok: false, reason: "past_or_present_subscription" };
  if (!candidate.trialEndsAt) return { ok: false, reason: "missing_trial_end" };
  const purgeAt = new Date(candidate.trialEndsAt).getTime() + READONLY_DAYS * 86_400_000;
  if (now.getTime() < purgeAt) return { ok: false, reason: "readonly_window" };
  return { ok: true };
}

export function purgeJobEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return trialPurgeEnabled(env);
}

export function warningKind(trialEndsAt: string, now = new Date()): "purge_j7" | "purge_j1" | null {
  const purgeAt = new Date(trialEndsAt).getTime() + READONLY_DAYS * 86_400_000;
  const days = Math.ceil((purgeAt - now.getTime()) / 86_400_000);
  if (days === 7) return "purge_j7";
  if (days === 1) return "purge_j1";
  return null;
}
