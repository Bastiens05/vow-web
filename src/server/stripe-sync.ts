import { billingPatchFromEvent, type BillingPatch } from "@/lib/domain/stripe-billing";
import { serviceClient } from "@/server/service";
import { stripeCallsAllowed } from "@/server/stripe";

type StripeObject = Record<string, unknown>;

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

async function savePatch(vendorId: string, patch: BillingPatch) {
  const admin = serviceClient();
  if (!admin) return;
  const saved = await admin.from("vendor_billing").update(patch).eq("vendor_id", vendorId);
  if (!saved.error) return;
  if (!/current_period_end|cancel_at_period_end|cancel_at|billing_interval/.test(saved.error.message)) return;
  const rest = { ...patch };
  delete rest.current_period_end;
  delete rest.cancel_at_period_end;
  delete rest.cancel_at;
  delete rest.billing_interval;
  await admin.from("vendor_billing").update(rest).eq("vendor_id", vendorId);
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

export async function syncVendorBillingFromStripe(input: {
  vendorId: string;
  customerId?: string | null;
  sessionId?: string | null;
  email?: string | null;
}): Promise<{ customerId: string | null; cancelAt: string | null; interval: "month" | "year" | null }> {
  if (!stripeCallsAllowed()) return { customerId: input.customerId ?? null, cancelAt: null, interval: null };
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
      if (patch) await savePatch(input.vendorId, patch);
    } else if (input.sessionId) {
      return { customerId: input.customerId ?? null, cancelAt: null, interval: null };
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

  if (!customerId) return { customerId: null, cancelAt: null, interval: null };

  const subscription = subscriptionId
    ? await stripeGet(`subscriptions/${encodeURIComponent(subscriptionId)}`)
    : pickSubscription(await stripeGet(`subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=5`));

  if (subscription) {
    const patch = billingPatchFromEvent("customer.subscription.updated", subscription, false);
    if (patch) {
      patch.stripe_customer_id = customerId;
      await savePatch(input.vendorId, patch);
    }
    const cancelAt =
      typeof subscription.cancel_at === "number" && subscription.cancel_at > 0
        ? new Date(subscription.cancel_at * 1000).toISOString()
        : null;
    return { customerId, cancelAt, interval: patch?.billing_interval ?? null };
  }

  await savePatch(input.vendorId, { stripe_customer_id: customerId });
  return { customerId, cancelAt: null, interval: null };
}
