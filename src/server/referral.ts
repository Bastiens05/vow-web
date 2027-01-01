import { PLAN_OFFERS, effectiveVendorPlan } from "@/lib/domain/plans";
import { referralCreditCents } from "@/lib/domain/referral";
import { serviceClient } from "@/server/service";
import { creditStripeCustomer } from "@/server/stripe";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

export async function creditReferrerIfNeeded(referredVendorId: string): Promise<void> {
  const admin = serviceClient();
  if (!admin) return;
  const { data: referral, error } = await admin
    .from("vendor_referrals")
    .select("referred_vendor_id, referrer_vendor_id, credited_at")
    .eq("referred_vendor_id", referredVendorId)
    .maybeSingle();
  if (error || !referral || referral.credited_at) return;

  const { data: referrer } = await admin
    .from("vendor_billing")
    .select("plan, discount_percent, stripe_customer_id, referral_credit_cents")
    .eq("vendor_id", referral.referrer_vendor_id)
    .maybeSingle();
  if (!referrer) return;

  const plan = effectiveVendorPlan(referrer.plan);
  const monthly = PLAN_OFFERS.find((item) => item.id === plan)?.cents ?? 3900;
  const credit = referralCreditCents(monthly, referrer.discount_percent);
  if (credit <= 0) return;

  let stripeCreditId: string | null = null;
  if (referrer.stripe_customer_id) {
    stripeCreditId = await creditStripeCustomer(
      referrer.stripe_customer_id,
      credit,
      `referral-${referral.referred_vendor_id}`,
    );
  }
  if (!stripeCreditId) {
    const pending = await admin
      .from("vendor_billing")
      .update({ referral_credit_cents: (referrer.referral_credit_cents ?? 0) + credit })
      .eq("vendor_id", referral.referrer_vendor_id);
    if (pending.error) return;
  }
  await admin
    .from("vendor_referrals")
    .update({
      subscribed_at: new Date().toISOString(),
      credited_at: new Date().toISOString(),
      credit_cents: credit,
      stripe_credit_id: stripeCreditId,
    })
    .eq("referred_vendor_id", referredVendorId)
    .is("credited_at", null);
}

export async function applyPendingReferralCredit(vendorId: string, customerId: string): Promise<void> {
  const admin = serviceClient();
  if (!admin) return;
  const { data, error } = await admin
    .from("vendor_billing")
    .select("referral_credit_cents")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (error || missing(error) || !data?.referral_credit_cents) return;
  const creditId = await creditStripeCustomer(customerId, data.referral_credit_cents, `referral-pending-${vendorId}`);
  if (!creditId) return;
  await admin.from("vendor_billing").update({ referral_credit_cents: 0 }).eq("vendor_id", vendorId);
}

export async function loadReferralCode(vendorId: string): Promise<string | null> {
  const admin = serviceClient();
  if (!admin) return null;
  const existing = await admin.from("vendor_referral_codes").select("code").eq("vendor_id", vendorId).maybeSingle();
  if (existing.data?.code) return existing.data.code;
  return null;
}
