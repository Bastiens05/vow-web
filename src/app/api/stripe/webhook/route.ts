import {
  billingPatchFromEvent,
  customerIdFrom,
  vendorIdFrom,
  type BillingPatch,
} from "@/lib/domain/stripe-billing";
import { stripMissingBillingColumns } from "@/lib/domain/billing-write";
import { snapshotFromSubscription } from "@/lib/domain/stripe-subscription";
import { applyPendingReferralCredit, creditReferrerIfNeeded } from "@/server/referral";
import { serviceClient } from "@/server/service";
import { liveWebhookBlocked } from "@/server/stripe";
import { constructStripeEvent } from "@/server/stripe-signature";
import { claimFounderSeatIfNeeded } from "@/server/stripe-sync";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const payload = await request.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const signature = request.headers.get("stripe-signature");
  const event = constructStripeEvent(payload, signature, secret);
  if (!event) {
    return Response.json({ error: "Signature invalide." }, { status: 400 });
  }
  if (liveWebhookBlocked(event.livemode) || liveWebhookBlocked((event.data.object as { livemode?: unknown }).livemode)) {
    return Response.json({ error: "Événement live refusé hors production." }, { status: 400 });
  }
  const type = event.type ?? "";
  const object = event.data?.object as unknown as Record<string, unknown> | undefined;
  if (!object) return Response.json({ received: true });

  const admin = serviceClient();
  if (!admin) return Response.json({ error: "Service indisponible." }, { status: 500 });

  let duplicate = false;
  if (event.id) {
    const claimed = await admin.from("stripe_webhook_events").insert({ id: event.id });
    if (claimed.error?.code === "23505") duplicate = true;
  }

  const vendorId = vendorIdFrom(object);
  const customer = customerIdFrom(object);
  let current: {
    vendor_id: string;
    comped: boolean;
    discount_percent: number | null;
    status: string;
    founder_forfeited?: boolean | null;
    beta_tester?: boolean | null;
    founder_unpaid_since?: string | null;
    stripe_subscription_id?: string | null;
  } | null = null;
  if (vendorId) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id, beta_tester")
      .eq("vendor_id", vendorId)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "vendor_id", vendorId));
  } else if (customer) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id, beta_tester")
      .eq("stripe_customer_id", customer)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "stripe_customer_id", customer));
  }
  if (!current) return Response.json({ received: true });

  const patch: BillingPatch | null = billingPatchFromEvent(type, object, current.comped);
  if (!patch) {
    if (duplicate) await repairFounderSeat(current, object);
    return Response.json({ received: true, duplicate });
  }

  if (type === "invoice.payment_failed" && current.founder_unpaid_since) {
    delete patch.founder_unpaid_since;
  }

  const forfeited = Boolean(current.founder_forfeited) || (patch.status === "expired" && current.discount_percent === 30);
  if (patch.status === "expired" && current.discount_percent === 30) {
    patch.discount_percent = null;
    patch.founder_forfeited = true;
  }

  if (!duplicate) {
    const saved = await admin.from("vendor_billing").update(patch).eq("vendor_id", current.vendor_id);
    if (saved.error) {
      const rest = stripMissingBillingColumns(patch, saved.error.message);
      if (rest) await admin.from("vendor_billing").update(rest).eq("vendor_id", current.vendor_id);
    }

  if (patch.status === "expired" && !current.comped) {
    await admin.rpc("release_founder_seat" as never, { p_vendor_id: current.vendor_id } as never);
  }
  }

  const refreshed = await admin
    .from("vendor_billing")
    .select("vendor_id, comped, discount_percent, status, founder_forfeited, beta_tester")
    .eq("vendor_id", current.vendor_id)
    .maybeSingle();
  const billing = refreshed.data ?? current;
  const snapshot = type.startsWith("customer.subscription.") ? snapshotFromSubscription(object) : null;
  if (!billing.comped && !forfeited) {
    await claimFounderSeatIfNeeded({
      vendorId: billing.vendor_id,
      status: billing.status,
      comped: billing.comped,
      forfeited: billing.founder_forfeited,
      betaTester: billing.beta_tester,
      discountPercent: billing.discount_percent,
      foundersCoupon: snapshot?.foundersCoupon,
    });
  }

  const { revalidatePath } = await import("next/cache");
  revalidatePath("/abonnement");
  revalidatePath("/reglages");

  if (!duplicate) {
    if (customer) await applyPendingReferralCredit(current.vendor_id, customer);
    if (patch.status === "active" || billing.status === "active") await creditReferrerIfNeeded(current.vendor_id);
  }

  return Response.json({ received: true, duplicate });
}

async function repairFounderSeat(
  current: {
    vendor_id: string;
    comped: boolean;
    discount_percent: number | null;
    status: string;
    founder_forfeited?: boolean | null;
    beta_tester?: boolean | null;
  },
  object: Record<string, unknown>,
) {
  const snapshot = snapshotFromSubscription(object);
  await claimFounderSeatIfNeeded({
    vendorId: current.vendor_id,
    status: current.status,
    comped: current.comped,
    forfeited: current.founder_forfeited,
    betaTester: current.beta_tester,
    discountPercent: current.discount_percent,
    foundersCoupon: snapshot.foundersCoupon,
  });
}

async function fallbackBilling(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  column: "vendor_id" | "stripe_customer_id",
  value: string,
) {
  const { data } = await admin
    .from("vendor_billing")
    .select("vendor_id, comped, discount_percent, status, founder_forfeited, founder_unpaid_since, stripe_subscription_id, beta_tester")
    .eq(column, value)
    .maybeSingle();
  return data;
}
