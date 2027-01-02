import { displayedVendorPlan, discountedMonthlyCents, formatMonthlyEuros, planLabel, PLAN_OFFERS, type VendorPlan } from "@/lib/domain/plans";
import { formatPriceEuros } from "@/lib/domain/founders";

export type SubscriptionBilling = {
  plan?: string | null;
  intended_plan?: string | null;
  status?: string | null;
  trial_ends_at?: string | null;
  stripe_subscription_id?: string | null;
  billing_interval?: string | null;
  current_period_end?: string | null;
  cancel_at?: string | null;
  discount_percent?: number | null;
  amount_cents?: number | null;
  comped?: boolean | null;
};

export function subscriptionInterval(value: string | null | undefined): "month" | "year" | null {
  if (value === "year" || value === "month") return value;
  return null;
}

/** Formule affichée : l'abonnement synchronisé, jamais intended_plan resté à l'inscription. */
export function syncedSubscriptionPlan(billing: SubscriptionBilling | null | undefined): VendorPlan {
  return displayedVendorPlan(billing);
}

export function subscriptionPriceLabel(
  plan: VendorPlan,
  interval: "month" | "year" | null,
  discountPercent: number | null | undefined,
  amountCents?: number | null,
): string {
  const offer = PLAN_OFFERS.find((item) => item.id === plan);
  const catalog = interval === "year" ? (offer?.yearlyCents ?? 0) : (offer?.cents ?? 0);
  const priced =
    typeof amountCents === "number"
      ? amountCents
      : discountPercent && discountPercent > 0
        ? discountedMonthlyCents(catalog, discountPercent)
        : catalog;
  if (interval === "year") return `${formatPriceEuros(priced)} / an`;
  return formatMonthlyEuros(priced);
}

export function subscriptionSummary(billing: SubscriptionBilling | null | undefined): {
  plan: VendorPlan;
  planLabel: string;
  intervalLabel: string | null;
  nextDueLabel: string | null;
  priceLabel: string;
} {
  const plan = syncedSubscriptionPlan(billing);
  const interval = subscriptionInterval(billing?.billing_interval);
  const due = billing?.cancel_at || billing?.current_period_end || null;
  const discount = billing?.comped ? null : billing?.discount_percent;
  return {
    plan,
    planLabel: planLabel(plan, Boolean(billing?.comped)),
    intervalLabel: interval === "year" ? "Annuel" : interval === "month" ? "Mensuel" : null,
    nextDueLabel: due
      ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(due))
      : null,
    priceLabel: subscriptionPriceLabel(plan, interval, discount, billing?.amount_cents),
  };
}
