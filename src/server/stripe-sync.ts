import { billingPatchFromEvent, type BillingPatch } from "@/lib/domain/stripe-billing";
import { stripMissingBillingColumns } from "@/lib/domain/billing-write";
import { shouldClaimFounderSeat } from "@/lib/domain/founder-claim";
import { snapshotFromSubscription, type SubscriptionSnapshot } from "@/lib/domain/stripe-subscription";
import { serviceClient } from "@/server/service";
import { stripeCallsAllowed } from "@/server/stripe";

type StripeObject = Record<string, unknown>;

const SUBSCRIPTION_EXPAND = "expand[]=items.data.price&expand[]=discounts&expand[]=discount.coupon";

async function stripeGet(path: string): Promise<StripeObject | null> {
  if (!stripeCallsAllowed()) return null;
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as StripeObject;
}

export async function saveBillingPatch(vendorId: string, patch: BillingPatch) {
  const admin = serviceClient();
  if (!admin) return;
  const saved = await admin.from("vendor_billing").update(patch).eq("vendor_id", vendorId);
  if (!saved.error) return;
  const rest = stripMissingBillingColumns(patch, saved.error.message);
  if (!rest) return;
  await admin.from("vendor_billing").update(rest).eq("vendor_id", vendorId);
}

async function claimFounderSeatIfNeeded(input: {
  vendorId: string;
  status: string | null | undefined;
  comped?: boolean | null;
  forfeited?: boolean | null;
  betaTester?: boolean | null;
  discountPercent?: number | null;
  foundersCoupon?: boolean | null;
}) {
  if (!shouldClaimFounderSeat(input)) return false;
  const admin = serviceClient();
  if (!admin) return false;
  const claimed = await admin.rpc("claim_founder_seat", { p_vendor_id: input.vendorId });
  if (claimed.data === true) {
    await saveBillingPatch(input.vendorId, { discount_percent: 30 });
    return true;
  }
  return false;
}

function pickSubscription(list: StripeObject | null): StripeObject | null {
  const data = Array.isArray(list?.data) ? list.data : [];
  const rows = data.filter((item): item is StripeObject => Boolean(item) && typeof item === "object");
  return (
    rows.find((row) => row.status === "active" || row.status === "trialing" || row.status === "past_due") ??
    rows[0] ??
    null
  );
}

async function hydrateSubscription(subscription: StripeObject): Promise<StripeObject> {
  const items = subscription.items && typeof subscription.items === "object" ? (subscription.items as StripeObject) : null;
  const data = Array.isArray(items?.data) ? items.data : [];
  const first = data[0] && typeof data[0] === "object" ? (data[0] as StripeObject) : null;
  if (typeof first?.price === "string") {
    const price = await stripeGet(`prices/${encodeURIComponent(first.price)}`);
    if (price) first.price = price;
  }
  const discounts = Array.isArray(subscription.discounts) ? subscription.discounts : [];
  if (discounts.length > 0 && typeof discounts[0] === "string") {
    const discount = await stripeGet(`discounts/${encodeURIComponent(discounts[0])}&expand[]=coupon`);
    if (discount) subscription.discounts = [discount];
  }
  return subscription;
}

export type BillingSyncResult = {
  customerId: string | null;
  cancelAt: string | null;
  interval: "month" | "year" | null;
  snapshot: SubscriptionSnapshot | null;
};

export async function syncVendorBillingFromStripe(input: {
  vendorId: string;
  customerId?: string | null;
  sessionId?: string | null;
  email?: string | null;
}): Promise<BillingSyncResult> {
  const empty: BillingSyncResult = { customerId: input.customerId ?? null, cancelAt: null, interval: null, snapshot: null };
  if (!stripeCallsAllowed()) return empty;
  let customerId = input.customerId ?? null;
  let subscriptionId: string | null = null;

  if (input.sessionId) {
    const session = await stripeGet(`checkout/sessions/${encodeURIComponent(input.sessionId)}`);
    const owner = typeof session?.client_reference_id === "string" ? session.client_reference_id : null;
    const metadata = session?.metadata && typeof session.metadata === "object" ? (session.metadata as StripeObject) : null;
    const vendor = owner ?? (typeof metadata?.vendor_id === "string" ? metadata.vendor_id : null);
    const sessionCustomer = typeof session?.customer === "string" ? session.customer : null;
    const sameCustomer = !input.customerId || !sessionCustomer || sessionCustomer === input.customerId;
    if (session && vendor === input.vendorId && sameCustomer) {
      if (sessionCustomer) customerId = sessionCustomer;
      if (typeof session.subscription === "string") subscriptionId = session.subscription;
      const patch = billingPatchFromEvent("checkout.session.completed", session, false);
      if (patch) await saveBillingPatch(input.vendorId, patch);
    } else if (input.sessionId) {
      return empty;
    }
  }

  if (!customerId) {
    const query = encodeURIComponent(`metadata['vendor_id']:'${input.vendorId}'`);
    const found = await stripeGet(`customers/search?query=${query}&limit=1`);
    const first = Array.isArray(found?.data) ? found.data[0] : null;
    if (first && typeof first === "object" && typeof (first as StripeObject).id === "string") {
      customerId = (first as StripeObject).id as string;
    }
  }

  if (!customerId && input.email) {
    const listed = await stripeGet(`customers?email=${encodeURIComponent(input.email)}&limit=5`);
    const rows = Array.isArray(listed?.data) ? listed.data : [];
    const match = rows.find((row) => {
      if (!row || typeof row !== "object") return false;
      const customer = row as StripeObject;
      const metadata = customer.metadata && typeof customer.metadata === "object" ? (customer.metadata as StripeObject) : null;
      return metadata?.vendor_id === input.vendorId && typeof customer.id === "string";
    });
    if (match && typeof match === "object") customerId = (match as StripeObject).id as string;
  }

  if (!customerId) return { customerId: null, cancelAt: null, interval: null, snapshot: null };

  const raw = subscriptionId
    ? await stripeGet(`subscriptions/${encodeURIComponent(subscriptionId)}?${SUBSCRIPTION_EXPAND}`)
    : pickSubscription(
        await stripeGet(`subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=5&expand[]=data.items.data.price&expand[]=data.discounts`),
      );

  if (raw) {
    const subscription = await hydrateSubscription(raw);
    const snapshot = snapshotFromSubscription(subscription);
    const patch = billingPatchFromEvent("customer.subscription.updated", subscription, false);
    if (patch) {
      patch.stripe_customer_id = customerId;
      if (snapshot.currentPeriodEnd) patch.current_period_end = snapshot.currentPeriodEnd;
      if (snapshot.interval) patch.billing_interval = snapshot.interval;
      await saveBillingPatch(input.vendorId, patch);
    }
    const admin = serviceClient();
    const current = admin
      ? await admin.from("vendor_billing").select("status, comped, founder_forfeited, beta_tester, discount_percent").eq("vendor_id", input.vendorId).maybeSingle()
      : null;
    await claimFounderSeatIfNeeded({
      vendorId: input.vendorId,
      status: patch?.status ?? current?.data?.status,
      comped: current?.data?.comped,
      forfeited: current?.data?.founder_forfeited,
      betaTester: current?.data?.beta_tester,
      discountPercent: current?.data?.discount_percent,
      foundersCoupon: snapshot.foundersCoupon,
    });
    return {
      customerId,
      cancelAt: snapshot.cancelAt,
      interval: snapshot.interval,
      snapshot,
    };
  }

  await saveBillingPatch(input.vendorId, { stripe_customer_id: customerId });
  return { customerId, cancelAt: null, interval: null, snapshot: null };
}

export { claimFounderSeatIfNeeded };
