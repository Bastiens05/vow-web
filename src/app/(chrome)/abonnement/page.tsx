import type { Metadata } from "next";
import { connection } from "next/server";
import { AccountNav } from "@/components/layout/account-nav";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BillingControls, PlanPicker } from "@/app/(chrome)/abonnement/offer";
import { vendorAccess } from "@/lib/domain/billing";
import { displayedVendorPlan, planLabel, testerOfferLabel } from "@/lib/domain/plans";
import { founderCheckoutEligible } from "@/lib/domain/founders";
import { subscriptionSummary } from "@/lib/domain/subscription-summary";
import { categoryLabel } from "@/lib/domain/categories";
import { SUPPORT_EMAIL } from "@/lib/contact";
import { requireSession } from "@/server/session";
import { paymentsOpenFor, stripeTestMode } from "@/server/stripe";
import { foundersPlacesLabel } from "@/lib/domain/founders";
import { loadFoundersOffer } from "@/server/founders";
import { startSubscriptionCheckout } from "@/server/actions/billing";
import { SwitchOfferForm } from "@/components/settings/switch-offer-form";
import { BILLING_YEARLY_ENABLED, SEPA_ENABLED } from "@/lib/domain/stripe-billing";

export const metadata: Metadata = { title: "Abonnement" };
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ paiement?: string; regle?: string; cgv?: string; session_id?: string; periode?: string; portail?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const yearly = BILLING_YEARLY_ENABLED && query.periode === "an";
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  let syncedInterval: "month" | "year" | null = null;
  let syncedPeriodEnd: string | null = null;
  let syncedAmount: number | null = null;
  let syncedDiscount: number | null = null;
  if (session.vendor && paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) {
    const { syncVendorBillingFromStripe } = await import("@/server/stripe-sync");
    const synced = await syncVendorBillingFromStripe({
      vendorId: session.vendor.id,
      customerId: session.billing?.stripe_customer_id ?? null,
      sessionId: query.session_id ?? null,
      email: session.email ?? session.profile.email,
    });
    syncedInterval = synced.interval;
    syncedPeriodEnd = synced.snapshot?.currentPeriodEnd ?? null;
    syncedAmount = synced.snapshot?.amountCents ?? null;
    syncedDiscount = synced.snapshot?.discountPercent ?? null;
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const refreshed = await supabase.from("vendor_billing").select("*").eq("vendor_id", session.vendor.id).maybeSingle();
    if (refreshed.data) session.billing = refreshed.data;
  }
  const storedInterval = session.billing && "billing_interval" in session.billing ? session.billing.billing_interval : null;
  const storedPeriod = session.billing && "current_period_end" in session.billing ? session.billing.current_period_end : null;
  const summary = subscriptionSummary({
    ...session.billing,
    billing_interval: syncedInterval ?? storedInterval,
    current_period_end: syncedPeriodEnd ?? storedPeriod,
    discount_percent: syncedDiscount ?? session.billing?.discount_percent,
    amount_cents: syncedAmount,
  });
  const comped = Boolean(session.billing?.comped);
  const access = vendorAccess({
    role: "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    trialStartedAt: session.billing && "trial_started_at" in session.billing ? session.billing.trial_started_at : null,
  });
  const plan = access.reason === "trial" && !session.billing?.stripe_subscription_id ? "pro" : displayedVendorPlan(session.billing);
  const trade = session.vendor ? categoryLabel(session.vendor.category) : null;
  const founders = await loadFoundersOffer();
  const founderDiscount = !comped && (syncedDiscount ?? session.billing?.discount_percent) ? (syncedDiscount ?? session.billing?.discount_percent ?? null) : null;
  const forfeited = Boolean(session.billing && "founder_forfeited" in session.billing && session.billing.founder_forfeited);
  const betaTester = Boolean(session.billing && "beta_tester" in session.billing && session.billing.beta_tester);
  const founderEligible = founderCheckoutEligible({
    betaTester,
    discountPercent: founderDiscount,
    forfeited,
    seatsOpen: Boolean(founders?.open),
  });
  const displayDiscount = founderDiscount ?? (founderEligible ? 30 : null);
  const paymentsOpen = paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin });

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 lg:py-12">
      <AccountNav admin={session.isAdmin} />
      <p className="text-xs font-medium text-gold-deep">Prestataires</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Trois formules.</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-muted">
        {displayDiscount === 30
          ? yearly
            ? "203 / 273 / 483 € par an, deux mois offerts."
            : "20,30 / 27,30 / 48,30 € par mois."
          : yearly
            ? "290 / 390 / 690 € par an, deux mois offerts."
            : "29 / 39 / 69 € par mois."}{" "}
        TVA non applicable, art. L.233-3 du CIBS. Essai Pro d&apos;un mois, sans carte. Le second shooter est gratuit. Les mariés ne paient jamais.{" "}
        {paymentsOpen ? (SEPA_ENABLED ? "Carte et prélèvement SEPA." : "Paiement par carte.") : "Paiement bientôt disponible."}
        {founderEligible
          ? paymentsOpen && founders?.open
            ? ` Offre fondateurs : −30 % à vie. ${foundersPlacesLabel(founders.remaining)}.`
            : paymentsOpen
              ? " L'offre fondateurs est close. Les 20 places sont prises."
              : " L'offre fondateurs reste fermée tant que le paiement n'est pas ouvert."
          : null}
      </p>
      <div className="mt-8">
        {BILLING_YEARLY_ENABLED ? (
          <div className="mb-4 flex gap-3 text-sm">
            <Link href="/abonnement" className={!yearly ? "underline underline-offset-4" : "text-muted"}>
              Mensuel
            </Link>
            <Link href="/abonnement?periode=an" className={yearly ? "underline underline-offset-4" : "text-muted"}>
              Annuel
            </Link>
          </div>
        ) : null}
        <PlanPicker
          current={plan}
          yearly={yearly}
          comped={comped}
          discountPercent={displayDiscount}
        />
      </div>
      <section className="mt-4 rounded-3xl border border-line bg-paper p-6">
        <p className="text-sm text-muted">
          {session.vendor?.business_name ?? "Votre activité"}
          {trade ? ` · ${trade}` : ""}
        </p>
        <p className="mt-3 text-lg font-semibold">
          Votre formule : {access.reason === "trial" && !session.billing?.stripe_subscription_id ? "Pro (essai d'un mois)" : planLabel(plan, comped && !session.billing?.tester_until)}
        </p>
        {session.billing?.stripe_subscription_id ? (
          <dl className="mt-3 grid gap-1 text-sm leading-6">
            {summary.intervalLabel ? (
              <div>
                <dt className="inline text-muted">Période : </dt>
                <dd className="inline">{summary.intervalLabel}</dd>
              </div>
            ) : null}
            {summary.nextDueLabel ? (
              <div>
                <dt className="inline text-muted">{session.billing.cancel_at || session.billing.cancel_at_period_end ? "Fin de période : " : "Prochaine échéance : "}</dt>
                <dd className="inline">{summary.nextDueLabel}</dd>
              </div>
            ) : null}
            {!comped ? (
              <div>
                <dt className="inline text-muted">Prix : </dt>
                <dd className="inline">
                  {summary.priceLabel}
                  {founderDiscount === 30 ? " (fondateur)" : founderDiscount ? ` (−${founderDiscount} %)` : ""}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {session.billing?.tester_until && session.billing.discount_percent != null ? (
          <p className="mt-3 text-sm leading-6">{testerOfferLabel(session.billing.tester_until, session.billing.discount_percent)}</p>
        ) : session.billing?.free_until && session.billing.discount_percent != null && !comped ? (
          <p className="mt-3 text-sm leading-6">{testerOfferLabel(session.billing.free_until, session.billing.discount_percent)}</p>
        ) : null}
        {session.billing?.tester_until ? null : (
          <p className="mt-3 text-sm leading-6">
            {comped
              ? "Cette formule vous est offerte, sans paiement ni date de fin."
              : access.reason === "trial" && access.daysLeft !== null
                ? `Il vous reste ${access.daysLeft} jour${access.daysLeft > 1 ? "s" : ""} d'essai.`
                : access.reason === "tester"
                  ? "Accès test, sans date de fin."
                  : access.reason === "active"
                    ? "Abonnement en cours."
                    : access.reason === "admin"
                      ? "Compte administrateur : l'accès n'est pas limité."
                      : "L'essai est terminé. Vos mariages restent enregistrés."}
          </p>
        )}
        {query.cgv === "1" ? <p className="mt-3 text-sm">Acceptez les CGV avant le paiement.</p> : null}
        {query.paiement === "indisponible" ? (
          <p className="mt-3 text-sm">
            Le paiement n&apos;a pas pu s&apos;ouvrir. Les prix Stripe doivent exister. Si cela continue, écrivez à{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        ) : null}
        {query.paiement === "client" ? (
          <p className="mt-3 text-sm">Ajoutez d&apos;abord un moyen de paiement.</p>
        ) : null}
        {query.regle === "1" ? <p className="mt-3 text-sm">Moyen de paiement enregistré.</p> : null}
        {query.portail === "1" ? <p className="mt-3 text-sm">Abonnement mis à jour.</p> : null}
        {query.paiement === "offre" ? (
          <p className="mt-3 text-sm">Pendant les 3 mois offerts, aucun paiement n&apos;est prélevé. Vous choisirez une formule à la fin.</p>
        ) : null}
        {session.billing?.status === "trialing" && !session.billing.stripe_subscription_id && !session.billing.beta_tester ? (
          <SwitchOfferForm />
        ) : null}
        <div className="mt-6">
          <BillingControls
            enabled={paymentsOpen}
            testMode={stripeTestMode() && paymentsOpen}
            hasCustomer={Boolean(session.billing?.stripe_customer_id)}
          />
        </div>
        {comped ? (
          <p className="mt-4 text-sm leading-6">
            Studio offert à vie. Les options payantes, comme une extension de stockage, restent facturées normalement.
          </p>
        ) : null}
        {paymentsOpen && !comped ? (
          <form action={startSubscriptionCheckout} className="mt-4 grid gap-3">
            <input type="hidden" name="plan" value={plan} />
            <input type="hidden" name="interval" value={yearly ? "year" : "month"} />
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="cgv" value="1" required />
              <span>
                J&apos;accepte les <Link href="/cgv">CGV d&apos;abonnement</Link>.
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm">
                {yearly ? "Souscrire à l'année" : "Souscrire au mois"}
              </button>
            </div>
          </form>
        ) : null}
        <p className="mt-4 text-sm text-muted">
          <Link href="/tarifs">Voir les tarifs</Link>
          {" · "}
          <Link href="/cgv">CGV d&apos;abonnement</Link>
        </p>
      </section>
    </div>
  );
}
