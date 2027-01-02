export const TRIAL_MONTHS = 1;
export const READONLY_DAYS = 30;

function addCalendarMonths(iso: string, months: number): number {
  const date = new Date(iso);
  const next = new Date(date.getTime());
  next.setUTCMonth(next.getUTCMonth() + months);
  return next.getTime();
}

export type TrialPhase = "trial" | "readonly" | "purged_window" | "active";

export function trialDaysLeft(trialStartedAt: string | null, trialEndsAt: string | null, now = new Date()): number | null {
  const end = trialEndsAt
    ? new Date(trialEndsAt).getTime()
    : trialStartedAt
      ? addCalendarMonths(trialStartedAt, TRIAL_MONTHS)
      : null;
  if (end == null) return null;
  const left = end - now.getTime();
  if (left <= 0) return 0;
  return Math.ceil(left / 86_400_000);
}

export function readonlyUntil(trialEndsAt: string): Date {
  return new Date(new Date(trialEndsAt).getTime() + READONLY_DAYS * 86_400_000);
}

export function trialPhase(input: {
  status: string | null;
  trialEndsAt: string | null;
  now?: Date;
}): TrialPhase {
  if (input.status === "active" || input.status === "tester") return "active";
  const now = input.now ?? new Date();
  if (!input.trialEndsAt) return input.status === "trialing" ? "trial" : "readonly";
  const ends = new Date(input.trialEndsAt).getTime();
  if (input.status === "trialing" && ends > now.getTime()) return "trial";
  if (now.getTime() < readonlyUntil(input.trialEndsAt).getTime()) return "readonly";
  return "purged_window";
}

export function trialBannerText(input: {
  phase: TrialPhase;
  daysLeft: number | null;
  endsOn: string;
  exportUntil: string;
}): string | null {
  if (input.phase === "trial" && input.daysLeft !== null) {
    if (input.daysLeft === 0) return `Votre essai Pro se termine aujourd'hui. Aucun paiement ne sera prélevé sans votre accord.`;
    if (input.daysLeft === 1) {
      return `Votre essai Pro se termine demain, le ${input.endsOn}. Choisissez une formule pour continuer, ou ne faites rien : aucun paiement ne sera prélevé.`;
    }
    if (input.daysLeft === 3) {
      return `Votre essai Pro se termine dans 3 jours, le ${input.endsOn}. Choisissez une formule si vous souhaitez continuer à profiter de Ringlink. Aucun paiement ne sera prélevé sans votre accord.`;
    }
    const unit = input.daysLeft > 1 ? "jours" : "jour";
    return `Essai Pro : encore ${input.daysLeft} ${unit}, jusqu'au ${input.endsOn}. Aucun paiement automatique.`;
  }
  if (input.phase === "readonly" || input.phase === "purged_window") {
    return `Votre essai Pro est terminé. Votre compte est en accès limité. Abonnez-vous ou exportez vos données avant le ${input.exportUntil}.`;
  }
  return null;
}

export function trialPurgeEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.FEATURE_TRIAL_PURGE === "true";
}
