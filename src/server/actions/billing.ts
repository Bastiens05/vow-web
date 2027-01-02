"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkoutOrigin } from "@/lib/env";
import { effectiveVendorPlan, isVendorPlan, planLabel } from "@/lib/domain/plans";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";
import { checkoutDecision, checkoutInterval } from "@/lib/domain/stripe-billing";
import { createBillingPortal, createVendorCheckout, paymentsOpenFor } from "@/server/stripe";
import { liveCheckoutBlocked } from "@/server/legal-address";

function refuseLiveCheckoutWithoutAddress(): void {
  if (!liveCheckoutBlocked()) return;
  console.error("Checkout refusé : Stripe est en mode live et l'adresse légale n'est pas publiée.");
  redirect("/abonnement?paiement=indisponible");
}

export async function chooseVendorPlan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return { error: "Réservé aux prestataires." };
  const requested = String(formData.get("plan") ?? "");
  if (!isVendorPlan(requested)) return { error: "Formule inconnue." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("choose_vendor_plan", { p_plan: requested });
  if (error || !data) return { error: "La formule n'a pas pu être enregistrée." };
  const plan = effectiveVendorPlan(String(data));
  revalidatePath("/abonnement");
  revalidatePath("/espace");
  if (plan !== requested || (session.billing?.comped && plan === "studio")) {
    return { success: "Formule Studio offerte, sans paiement." };
  }
  return { success: `Formule ${planLabel(plan)} enregistrée. Le paiement en ligne reste fermé.` };
}

export async function startPaymentSetup(): Promise<void> {
  const session = await requireSession();
  if (!session.vendor || !paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) redirect("/abonnement");
  refuseLiveCheckoutWithoutAddress();
  const email = session.email ?? session.profile.email;
  const origin = checkoutOrigin();
  const billing = session.billing;
  const decision = checkoutDecision({
    plan: effectiveVendorPlan(billing?.plan),
    comped: Boolean(billing?.comped),
    status: billing?.status ?? null,
    freeUntil: billing?.free_until ?? null,
    testerUntil: billing?.tester_until ?? null,
    discountPercent: billing?.discount_percent ?? null,
    founderForfeited: Boolean(billing && "founder_forfeited" in billing && billing.founder_forfeited),
    trialEndsAt: billing?.trial_ends_at ?? null,
    now: new Date(),
  });
  const checkout = await createVendorCheckout({
    email,
    successUrl: `${origin}/abonnement?regle=1&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}/abonnement`,
    decision,
    customerId: billing?.stripe_customer_id ?? null,
    vendorId: session.vendor.id,
  });
  if (!checkout.url) redirect("/abonnement?paiement=indisponible");
  redirect(checkout.url);
}

export async function startSubscriptionCheckout(formData: FormData): Promise<void> {
  const session = await requireSession();
  const returnTo = String(formData.get("retour") ?? "") === "tarifs" ? "/tarifs" : "/abonnement";
  if (!session.vendor || !paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) redirect(`${returnTo}?paiement=bientot`);
  refuseLiveCheckoutWithoutAddress();
  if (formData.get("cgv") !== "1") redirect(`${returnTo}?cgv=1`);
  const intended = session.billing && "intended_plan" in session.billing ? session.billing.intended_plan : null;
  const requested = String(formData.get("plan") ?? intended ?? session.billing?.plan ?? "pro");
  const interval = checkoutInterval(String(formData.get("interval") ?? "month"));
  const plan = isVendorPlan(requested) ? requested : effectiveVendorPlan(typeof intended === "string" ? intended : session.billing?.plan);
  const switchUntil = session.billing && "switch_offer_until" in session.billing ? session.billing.switch_offer_until : null;
  if (typeof switchUntil === "string" && new Date(switchUntil).getTime() > Date.now()) {
    redirect(`${returnTo}?paiement=offre`);
  }
  const forfeited = Boolean(session.billing && "founder_forfeited" in session.billing && session.billing.founder_forfeited);
  const { loadFoundersOffer } = await import("@/server/founders");
  const { founderCheckoutEligible } = await import("@/lib/domain/founders");
  const founders = await loadFoundersOffer();
  const betaTester = Boolean(session.billing && "beta_tester" in session.billing && session.billing.beta_tester);
  const decision = checkoutDecision({
    plan,
    comped: Boolean(session.billing?.comped),
    status: session.billing?.status ?? null,
    freeUntil: session.billing?.free_until ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    discountPercent: session.billing?.discount_percent ?? null,
    foundersOpen: founderCheckoutEligible({
      betaTester,
      discountPercent: session.billing?.discount_percent ?? null,
      forfeited,
      seatsOpen: Boolean(founders?.open),
    }),
    founderForfeited: forfeited,
    interval,
    subscribe: true,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    now: new Date(),
  });
  const origin = checkoutOrigin();
  const checkout = await createVendorCheckout({
    email: session.email ?? session.profile.email,
    successUrl: `${origin}${returnTo}?regle=1&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}${returnTo}`,
    decision,
    customerId: session.billing?.stripe_customer_id ?? null,
    vendorId: session.vendor.id,
  });
  if (!checkout.url) redirect(`${returnTo}?paiement=indisponible`);
  redirect(checkout.url);
}

export async function openBillingPortal(): Promise<void> {
  const session = await requireSession();
  if (!session.vendor || !paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) redirect("/reglages?v=abonnement&portail=erreur");
  const { syncVendorBillingFromStripe } = await import("@/server/stripe-sync");
  const synced = await syncVendorBillingFromStripe({
    vendorId: session.vendor.id,
    customerId: session.billing?.stripe_customer_id ?? null,
    email: session.email ?? session.profile.email,
  });
  const customerId = synced.customerId ?? session.billing?.stripe_customer_id;
  if (!customerId) redirect("/reglages?v=abonnement&portail=erreur");
  const portal = await createBillingPortal({
    customerId,
    returnUrl: `${checkoutOrigin()}/reglages?v=abonnement`,
  });
  if (!portal.url) redirect("/reglages?v=abonnement&portail=erreur");
  redirect(portal.url);
}
