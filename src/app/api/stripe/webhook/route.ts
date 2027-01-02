import {
  billingPatchFromEvent,
  customerIdFrom,
  vendorIdFrom,
  type BillingPatch,
} from "@/lib/domain/stripe-billing";
import { applyPendingReferralCredit, creditReferrerIfNeeded } from "@/server/referral";
import { serviceClient } from "@/server/service";
import { liveWebhookBlocked, removeFoundersCoupon } from "@/server/stripe";
import { verifyStripeSignature } from "@/server/stripe-signature";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const payload = await request.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const signature = request.headers.get("stripe-signature");
  if (!verifyStripeSignature(payload, signature, secret)) {
    return Response.json({ error: "Signature invalide." }, { status: 400 });
  }
  let event: { type?: string; livemode?: boolean; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(payload) as { type?: string; livemode?: boolean; data?: { object?: Record<string, unknown> } };
  } catch {
    return Response.json({ error: "Corps illisible." }, { status: 400 });
  }
  if (liveWebhookBlocked(event.livemode) || liveWebhookBlocked(event.data?.object?.livemode)) {
    return Response.json({ error: "Événement live refusé hors production." }, { status: 400 });
  }
  const type = event.type ?? "";
  const object = event.data?.object;
  if (!object) return Response.json({ received: true });

  const admin = serviceClient();
  if (!admin) return Response.json({ error: "Service indisponible." }, { status: 500 });

  const vendorId = vendorIdFrom(object);
  const customer = customerIdFrom(object);
  let current: {
    vendor_id: string;
    comped: boolean;
    discount_percent: number | null;
    status: string;
    founder_forfeited?: boolean | null;
    founder_unpaid_since?: string | null;
    stripe_subscription_id?: string | null;
  } | null = null;
  if (vendorId) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id")
      .eq("vendor_id", vendorId)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "vendor_id", vendorId));
  } else if (customer) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id")
      .eq("stripe_customer_id", customer)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "stripe_customer_id", customer));
  }
  if (!current) return Response.json({ received: true });

  const patch: BillingPatch | null = billingPatchFromEvent(type, object, current.comped);
  if (!patch) return Response.json({ received: true });

  if (type === "invoice.payment_failed" && current.founder_unpaid_since) {
    delete patch.founder_unpaid_since;
  }

  const forfeited = Boolean(current.founder_forfeited) || (patch.status === "expired" && current.discount_percent === 30);
  if (patch.status === "expired" && current.discount_percent === 30) {
    patch.discount_percent = null;
    patch.founder_forfeited = true;
  }

  await admin.from("vendor_billing").update(patch).eq("vendor_id", current.vendor_id);

  if (patch.status === "expired" && !current.comped) {
    await admin.rpc("release_founder_seat" as never, { p_vendor_id: current.vendor_id } as never);
  }

  if (patch.status === "active" && !current.comped && !forfeited) {
    const claimed = (await admin.rpc("claim_founder_seat" as never, { p_vendor_id: current.vendor_id } as never)) as {
      data: boolean | null;
      error: { message?: string } | null;
    };
    if (!claimed.error && claimed.data !== true) {
      await admin.from("vendor_billing").update({ discount_percent: null }).eq("vendor_id", current.vendor_id);
      const subscriptionId = patch.stripe_subscription_id ?? current.stripe_subscription_id;
      if (subscriptionId) await removeFoundersCoupon(subscriptionId);
    }
  }

  if (customer) await applyPendingReferralCredit(current.vendor_id, customer);
  if (patch.status === "active") await creditReferrerIfNeeded(current.vendor_id);

  return Response.json({ received: true });
}

async function fallbackBilling(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  column: "vendor_id" | "stripe_customer_id",
  value: string,
) {
  const { data } = await admin
    .from("vendor_billing")
    .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id")
    .eq(column, value)
    .maybeSingle();
  return data;
}
