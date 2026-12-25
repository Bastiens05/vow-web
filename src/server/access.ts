import { vendorAccess, type AccessDecision } from "@/lib/domain/billing";
import { vendorFeaturePlan, type VendorPlan } from "@/lib/domain/plans";
import type { SessionProfile } from "@/server/session";

export function sessionAccess(session: Pick<SessionProfile, "profile" | "isAdmin" | "billing" | "vendor" | "complimentary">): AccessDecision {
  return vendorAccess({
    role: session.profile.role === "couple" ? "couple" : "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    createdAt: session.vendor?.created_at ?? session.profile.created_at,
    complimentary: session.complimentary,
    comped: Boolean(session.billing?.comped),
  });
}

export function sessionFeaturePlan(session: Pick<SessionProfile, "profile" | "isAdmin" | "billing" | "vendor" | "complimentary">): VendorPlan {
  const access = sessionAccess(session);
  return vendorFeaturePlan(session.billing?.plan, access.reason === "trial" || access.reason === "complimentary");
}
