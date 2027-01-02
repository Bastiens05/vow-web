import {
  billingPatchFromEvent,
  customerIdFrom,
  vendorIdFrom,
  type BillingPatch,
} from "@/lib/domain/stripe-billing";
import { applyPendingReferralCredit, creditReferrerIfNeeded } from "@/server/referral";
import { serviceClient } from "@/server/service";
import { liveWebhookBlocked } from "@/server/stripe";
import { constructStripeEvent } from "@/server/stripe-signature";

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

  if (event.id) {
    const claimed = await admin.from("stripe_webhook_events").insert({ id: event.id });
    if (claimed.error?.code === "23505") return Response.json({ received: true, duplicate: true });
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
  } | null = null;
  if (vendorId) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, beta_tester")
      .eq("vendor_id", vendorId)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "vendor_id", vendorId));
  } else if (customer) {
    const selected = await admin
      .from("vendor_billing")
      .select("vendor_id, comped, discount_percent, status, founder_forfeited, beta_tester")
      .eq("stripe_customer_id", customer)
      .maybeSingle();
    current = selected.data ?? (await fallbackBilling(admin, "stripe_customer_id", customer));
  }
  if (!current) return Response.json({ received: true });

  const patch: BillingPatch | null = billingPatchFromEvent(type, object, current.comped);
  if (!patch) return Response.json({ received: true });

  const forfeited = Boolean(current.founder_forfeited) || (patch.status === "expired" && current.discount_percent === 30);
  if (patch.status === "expired" && current.discount_percent === 30) {
    patch.discount_percent = null;
    patch.founder_forfeited = true;
  }

  if (patch.status === "active" && !current.comped && !forfeited) {
    const eligible = current.discount_percent === 30 || Boolean(current.beta_tester);
    if (eligible) {
      const claimed = await admin.rpc("claim_founder_seat", { p_vendor_id: current.vendor_id });
      if (claimed.data === true || current.discount_percent === 30) patch.discount_percent = 30;
    }
  }

  const saved = await admin.from("vendor_billing").update(patch).eq("vendor_id", current.vendor_id);
  if (saved.error && /current_period_end|cancel_at_period_end|cancel_at|billing_interval/.test(saved.error.message)) {
    const rest = { ...patch };
    delete rest.current_period_end;
    delete rest.cancel_at_period_end;
    delete rest.cancel_at;
    delete rest.billing_interval;
    await admin.from("vendor_billing").update(rest).eq("vendor_id", current.vendor_id);
  }
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/abonnement");
  revalidatePath("/reglages");

  if (customer) await applyPendingReferralCredit(current.vendor_id, customer);
  if (patch.status === "active") await creditReferrerIfNeeded(current.vendor_id);

  return Response.json({ received: true });
}

async function fallbackBilling(
  admin: NonNullable<ReturnType<typeof serviceClient>>,
  column: "vendor_id" | "stripe_customer_id",
  value: string,
) {
  const { data } = await admin.from("vendor_billing").select("vendor_id, comped, discount_percent, status, beta_tester").eq(column, value).maybeSingle();
  return data;
}
