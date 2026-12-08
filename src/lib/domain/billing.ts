export const TRIAL_DAYS = 14;
export const PLAN_CENTS = 1900;
export const PLAN_LABEL = "19 €/mois";
export const GRATUIT_ACTIVE_WEDDINGS = 1;

export type BillingStatus = "trialing" | "active" | "expired" | "tester";

export type AccessInput = {
  role: "vendor" | "couple";
  isAdmin: boolean;
  status: BillingStatus | null;
  trialEndsAt: string | null;
  testerUntil: string | null;
  createdAt?: string | null;
  complimentary?: boolean;
  comped?: boolean;
  now?: Date;
};

export type AccessReason = "couple" | "admin" | "trial" | "active" | "tester" | "complimentary" | "gratuit";

export type AccessDecision = {
  allowed: boolean;
  reason: AccessReason;
  daysLeft: number | null;
  /** null = pas de plafond. 1 = formule Gratuit. */
  weddingLimit: number | null;
};

function daysUntil(iso: string, now: Date): number {
  const end = new Date(iso).getTime();
  const left = end - now.getTime();
  if (left <= 0) return 0;
  return Math.ceil(left / 86_400_000);
}

/** Fin d'essai = création du compte + 14 jours. Pas de nouvelle colonne. */
export function trialEndIso(createdAt: string, days = TRIAL_DAYS): string {
  const start = new Date(createdAt).getTime();
  if (Number.isNaN(start)) return createdAt;
  return new Date(start + days * 86_400_000).toISOString();
}

/** La base écrit encore +7 jours tant que la migration n'est pas appliquée. On rallonge cet ancien défaut à 14 jours. Une date explicite, plus courte ou plus longue, reste respectée. */
export function effectiveTrialEnd(trialEndsAt: string | null | undefined, createdAt: string | null | undefined): string | null {
  const canonical = createdAt ? trialEndIso(createdAt) : null;
  if (!trialEndsAt) return canonical;
  if (!createdAt || !canonical) return trialEndsAt;
  const stored = new Date(trialEndsAt).getTime();
  const legacy = new Date(trialEndIso(createdAt, 7)).getTime();
  if (Number.isNaN(stored) || Number.isNaN(legacy)) return trialEndsAt;
  if (Math.abs(stored - legacy) < 36 * 3_600_000) return canonical;
  return trialEndsAt;
}

const OPEN_ACCESS = { allowed: true, daysLeft: null, weddingLimit: null } as const;

export function vendorAccess(input: AccessInput): AccessDecision {
  if (input.role === "couple") return { ...OPEN_ACCESS, reason: "couple" };
  if (input.isAdmin) return { ...OPEN_ACCESS, reason: "admin" };
  if (input.complimentary) return { ...OPEN_ACCESS, reason: "complimentary" };
  if (input.comped) return { ...OPEN_ACCESS, reason: "active" };

  const now = input.now ?? new Date();
  if (input.status === "active") return { ...OPEN_ACCESS, reason: "active" };
  if (input.status === "tester") {
    if (!input.testerUntil || new Date(input.testerUntil).getTime() > now.getTime()) {
      return { ...OPEN_ACCESS, reason: "tester" };
    }
  }

  const end = effectiveTrialEnd(input.trialEndsAt, input.createdAt);
  if (end) {
    const daysLeft = daysUntil(end, now);
    if (daysLeft > 0) return { allowed: true, reason: "trial", daysLeft, weddingLimit: null };
  }
  return { allowed: true, reason: "gratuit", daysLeft: 0, weddingLimit: GRATUIT_ACTIVE_WEDDINGS };
}

export type WeddingLimitRow = { id: string; weddingDate: string; isDemo: boolean };

/** null = tous les mariages s'écrivent.
 *  Le plafond compte tous les mariages créés, du plus ancien au plus récent.
 *  Un mariage dont la date est passée reste consultable, jamais éditable.
 */
export function writableWeddingIds(weddings: readonly WeddingLimitRow[], limit: number | null, today: string): Set<string> | null {
  if (limit === null) return null;
  const real = weddings.filter((wedding) => !wedding.isDemo).sort((a, b) => a.weddingDate.localeCompare(b.weddingDate));
  const included = real.slice(0, Math.max(0, limit));
  return new Set(included.filter((wedding) => wedding.weddingDate >= today).map((wedding) => wedding.id));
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
  "/confidentialite",
  "/mentions-legales",
  "/ringlink",
  "/tarifs",
  "/presentation",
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
