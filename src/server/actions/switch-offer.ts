"use server";

import { revalidatePath } from "next/cache";
import { isVendorPlan } from "@/lib/domain/plans";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";
import { serviceClient } from "@/server/service";

function sirenFrom(value: string | null | undefined): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length === 14) return digits.slice(0, 9);
  if (digits.length === 9) return digits;
  return null;
}

export async function requestSwitchOffer(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const billing = session.billing;
  if (!billing || billing.status !== "trialing" || billing.stripe_subscription_id) return;
  if ("beta_tester" in billing && billing.beta_tester) return;
  const plan = String(formData.get("plan") ?? "");
  const proof = String(formData.get("proof") ?? "").trim();
  if (!isVendorPlan(plan) || proof.length < 8) return;
  const supabase = await createClient();
  const { data: identity } = await supabase.from("vendor_billing_identity").select("siret").eq("vendor_id", session.vendor.id).maybeSingle();
  const siren = sirenFrom(identity?.siret);
  if (!siren) return;
  await supabase.from("switch_offers").insert({
    vendor_id: session.vendor.id,
    siren,
    plan,
    proof_note: proof.slice(0, 2000),
    status: "pending",
  });
  revalidatePath("/abonnement");
}

export async function decideSwitchOffer(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.isAdmin) return;
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!id || (decision !== "approved" && decision !== "rejected")) return;
  const admin = serviceClient();
  if (!admin) return;
  const { data: offer } = await admin.from("switch_offers").select("*").eq("id", id).maybeSingle();
  if (!offer || offer.status !== "pending") return;
  if (decision === "rejected") {
    await admin.from("switch_offers").update({ status: "rejected", decided_at: new Date().toISOString(), proof_note: "" }).eq("id", id);
    revalidatePath("/admin");
    return;
  }
  const until = new Date();
  until.setUTCMonth(until.getUTCMonth() + 3);
  const ends = until.toISOString();
  await admin
    .from("vendor_billing")
    .update({
      status: "trialing",
      plan: offer.plan,
      intended_plan: offer.plan,
      trial_ends_at: ends,
      switch_offer_until: ends,
      discount_percent: null,
    })
    .eq("vendor_id", offer.vendor_id)
    .is("stripe_subscription_id", null);
  await admin.from("switch_offers").update({ status: "approved", decided_at: new Date().toISOString(), proof_note: "" }).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/abonnement");
}
