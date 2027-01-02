export const TRIAL_MONTHS = 1;
export const PLAN_CENTS = 3900;
export const PLAN_LABEL = "39 € / mois";

export type BillingStatus = "trialing" | "active" | "expired" | "tester";

export type AccessInput = {
  role: "vendor" | "couple";
  isAdmin: boolean;
  status: BillingStatus | null;
  trialEndsAt: string | null;
  testerUntil: string | null;
  trialStartedAt?: string | null;
  switchOfferUntil?: string | null;
  now?: Date;
};

export type AccessDecision = {
  allowed: boolean;
  reason: "couple" | "admin" | "trial" | "active" | "tester" | "readonly" | "expired" | "legacy";
  daysLeft: number | null;
};

/** La lecture seule après essai ne s'applique qu'aux essais ouverts avec les règles de 2027. */
export function trialReadOnlyApplies(trialStartedAt: string | null | undefined): boolean {
  return Boolean(trialStartedAt);
}

function daysUntil(iso: string, now: Date): number {
  const end = new Date(iso).getTime();
  const left = end - now.getTime();
  if (left <= 0) return 0;
  return Math.ceil(left / 86_400_000);
}

export function vendorAccess(input: AccessInput): AccessDecision {
  if (input.role === "couple") return { allowed: true, reason: "couple", daysLeft: null };
  if (input.isAdmin) return { allowed: true, reason: "admin", daysLeft: null };

  const now = input.now ?? new Date();
  if (input.status === "active") return { allowed: true, reason: "active", daysLeft: null };
  if (input.status === "tester") {
    if (!input.testerUntil || new Date(input.testerUntil).getTime() > now.getTime()) {
      return { allowed: true, reason: "tester", daysLeft: input.testerUntil ? daysUntil(input.testerUntil, now) : null };
    }
    const readonlyUntil = new Date(input.testerUntil).getTime() + 30 * 86_400_000;
    if (now.getTime() < readonlyUntil) return { allowed: true, reason: "readonly", daysLeft: 0 };
    return { allowed: false, reason: "expired", daysLeft: 0 };
  }
  if (input.switchOfferUntil && new Date(input.switchOfferUntil).getTime() > now.getTime()) {
    return { allowed: true, reason: "trial", daysLeft: daysUntil(input.switchOfferUntil, now) };
  }
  if (input.status === "trialing" && input.trialEndsAt) {
    const daysLeft = daysUntil(input.trialEndsAt, now);
    if (daysLeft > 0) return { allowed: true, reason: "trial", daysLeft };
  }
  if (!trialReadOnlyApplies(input.trialStartedAt)) {
    return { allowed: true, reason: "legacy", daysLeft: 0 };
  }
  if (input.trialEndsAt) {
    const until = new Date(input.trialEndsAt).getTime() + 30 * 86_400_000;
    if (now.getTime() < until) return { allowed: true, reason: "readonly", daysLeft: 0 };
  }
  return { allowed: true, reason: "readonly", daysLeft: 0 };
}

const OPEN = [
  "/abonnement",
  "/reglages",
  "/coffre-fort",
  "/admin",
  "/connexion",
  "/inscription",
  "/bienvenue",
  "/cgu",
  "/cgv",
  "/tarifs",
  "/devenir-testeur",
  "/confidentialite",
  "/sous-traitance",
  "/charte-testeurs",
  "/texte-couples-testeurs",
  "/mentions-legales",
  "/contact",
];

export function subscriptionGate(pathname: string): boolean {
  if (!pathname || pathname === "/") return false;
  if (OPEN.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
  if (pathname.startsWith("/auth/")) return false;
  if (pathname.startsWith("/invitation/")) return false;
  if (pathname.startsWith("/demande/")) return false;
  if (pathname.startsWith("/p/")) return false;
  if (pathname.startsWith("/rsvp/")) return false;
  if (pathname.startsWith("/m/")) return false;
  if (pathname.startsWith("/desabonnement/")) return false;
  if (pathname.startsWith("/equipe/")) return false;
  if (pathname.startsWith("/r/")) return false;
  return true;
}
