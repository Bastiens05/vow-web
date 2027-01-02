import { planFromLookup, type BillingInterval } from "@/lib/domain/stripe-billing";
import type { VendorPlan } from "@/lib/domain/plans";
import { FOUNDERS_COUPON_ID } from "@/lib/domain/founders";

type StripeObject = Record<string, unknown>;

function asObject(value: unknown): StripeObject | null {
  return value && typeof value === "object" ? (value as StripeObject) : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function firstItem(subscription: StripeObject): StripeObject | null {
  const items = asObject(subscription.items);
  const data = Array.isArray(items?.data) ? items.data : [];
  return asObject(data[0]);
}

function priceObject(subscription: StripeObject): StripeObject | null {
  const item = firstItem(subscription);
  return asObject(item?.price) ?? asObject(item?.plan);
}

export function subscriptionPeriodEndIso(subscription: StripeObject): string | null {
  const direct = subscription.current_period_end;
  if (typeof direct === "number" && direct > 0) return new Date(direct * 1000).toISOString();
  const nested = firstItem(subscription)?.current_period_end;
  if (typeof nested === "number" && nested > 0) return new Date(nested * 1000).toISOString();
  return null;
}

export function subscriptionIntervalOf(subscription: StripeObject): BillingInterval | null {
  const price = priceObject(subscription);
  const recurring = asObject(price?.recurring);
  const interval = text(recurring?.interval) ?? text(price?.interval);
  if (interval === "year" || interval === "month") return interval;
  const lookup = text(price?.lookup_key);
  if (lookup?.endsWith("_yearly")) return "year";
  if (lookup) return "month";
  return null;
}

export function subscriptionPlanOf(subscription: StripeObject): VendorPlan | null {
  return planFromLookup(text(priceObject(subscription)?.lookup_key));
}

function couponOf(subscription: StripeObject): StripeObject | null {
  const legacy = asObject(asObject(subscription.discount)?.coupon) ?? asObject(subscription.discount);
  if (legacy && (typeof legacy.percent_off === "number" || text(legacy.id))) return asObject(legacy.coupon) ?? legacy;
  const discounts = Array.isArray(subscription.discounts) ? subscription.discounts : [];
  for (const entry of discounts) {
    const discount = asObject(entry);
    const coupon = asObject(discount?.coupon) ?? asObject(asObject(discount?.source)?.coupon);
    if (coupon) return coupon;
  }
  return null;
}

export function subscriptionDiscountPercent(subscription: StripeObject): number | null {
  const coupon = couponOf(subscription);
  if (typeof coupon?.percent_off === "number" && coupon.percent_off > 0) return coupon.percent_off;
  if (text(coupon?.id) === FOUNDERS_COUPON_ID) return 30;
  return null;
}

export function subscriptionHasFoundersCoupon(subscription: StripeObject): boolean {
  const coupon = couponOf(subscription);
  return text(coupon?.id) === FOUNDERS_COUPON_ID || subscriptionDiscountPercent(subscription) === 30;
}

/** Montant récurrent après coupon, en centimes. */
export function subscriptionAmountCents(subscription: StripeObject): number | null {
  const price = priceObject(subscription);
  const unit = typeof price?.unit_amount === "number" ? price.unit_amount : typeof price?.amount === "number" ? price.amount : null;
  if (unit == null) return null;
  const percent = subscriptionDiscountPercent(subscription);
  if (!percent) return unit;
  return Math.floor((unit * (100 - percent)) / 100);
}

export type SubscriptionSnapshot = {
  plan: VendorPlan | null;
  interval: BillingInterval | null;
  currentPeriodEnd: string | null;
  cancelAt: string | null;
  amountCents: number | null;
  discountPercent: number | null;
  foundersCoupon: boolean;
};

export function snapshotFromSubscription(subscription: StripeObject): SubscriptionSnapshot {
  const cancelAt =
    typeof subscription.cancel_at === "number" && subscription.cancel_at > 0
      ? new Date(subscription.cancel_at * 1000).toISOString()
      : null;
  return {
    plan: subscriptionPlanOf(subscription),
    interval: subscriptionIntervalOf(subscription),
    currentPeriodEnd: subscriptionPeriodEndIso(subscription),
    cancelAt,
    amountCents: subscriptionAmountCents(subscription),
    discountPercent: subscriptionDiscountPercent(subscription),
    foundersCoupon: subscriptionHasFoundersCoupon(subscription),
  };
}
