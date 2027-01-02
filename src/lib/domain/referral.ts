export const REFERRAL_COUPON_ID = "ringlink_parrain_mois";
export const REFERRAL_QUERY = "parrain";

export function normalizeReferralCode(value: string | null | undefined): string | null {
  const clean = (value ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6,12}$/.test(clean)) return null;
  return clean;
}

export function referralSignupHref(code: string, plan?: string): string {
  const params = new URLSearchParams({ role: "vendor", [REFERRAL_QUERY]: code });
  if (plan) params.set("formule", plan);
  return `/inscription?${params.toString()}`;
}

export function referralSharePath(code: string): string {
  return `/tarifs?${REFERRAL_QUERY}=${encodeURIComponent(code)}`;
}

/** Un mois offert : le tarif mensuel réellement payé, après remise fondateurs le cas échéant. */
export function referralCreditCents(monthlyCents: number, discountPercent: number | null): number {
  const base = Math.max(0, Math.floor(monthlyCents));
  if (!discountPercent || discountPercent <= 0) return base;
  if (discountPercent >= 100) return 0;
  return Math.floor((base * (100 - discountPercent)) / 100);
}
