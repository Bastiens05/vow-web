import type { Metadata } from "next";
import { AccountNav } from "@/components/layout/account-nav";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BillingControls, PlanPicker } from "@/app/(chrome)/abonnement/offer";
import { vendorAccess } from "@/lib/domain/billing";
import { effectiveVendorPlan, planLabel, testerOfferLabel } from "@/lib/domain/plans";
import { categoryLabel } from "@/lib/domain/categories";
import { SUPPORT_EMAIL } from "@/lib/contact";
import { requireSession } from "@/server/session";
import { stripeEnabled, stripeTestMode } from "@/server/stripe";
import { foundersPlacesLabel } from "@/lib/domain/founders";
import { loadFoundersOffer } from "@/server/founders";
import { startSubscriptionCheckout } from "@/server/actions/billing";
import { BILLING_YEARLY_ENABLED, SEPA_ENABLED } from "@/lib/domain/stripe-billing";

export const metadata: Metadata = { title: "Abonnement" };

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ paiement?: string; regle?: string; cgv?: string }>;
}) {
  const query = await searchParams;
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const intended = session.billing && "intended_plan" in session.billing ? session.billing.intended_plan : null;
  const storedPlan = effectiveVendorPlan(typeof intended === "string" && intended ? intended : session.billing?.plan);
  const comped = Boolean(session.billing?.comped);
  const access = vendorAccess({
    role: "vendor",
    isAdmin: session.isAdmin,
    status: session.billing?.status ?? null,
    trialEndsAt: session.billing?.trial_ends_at ?? null,
    testerUntil: session.billing?.tester_until ?? null,
    trialStartedAt: session.billing && "trial_started_at" in session.billing ? session.billing.trial_started_at : null,
  });
  const plan = access.reason === "trial" ? "pro" : storedPlan;
  const trade = session.vendor ? categoryLabel(session.vendor.category) : null;
  const founders = await loadFoundersOffer();

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 lg:py-12">
      <AccountNav admin={session.isAdmin} />
      <p className="text-xs font-medium text-gold-deep">Prestataires</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Trois formules.</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-muted">
        29 / 39 / 69 €. TVA non applicable, art. L.233-3 du CIBS. Essai Pro 14 jours, sans carte. Le second shooter est gratuit. Les mariés ne paient jamais.{" "}
        {stripeEnabled() ? (SEPA_ENABLED ? "Carte et prélèvement SEPA." : "Paiement par carte.") : "Paiement bientôt disponible."}{" "}
        {stripeEnabled() && founders?.open && foundersPlacesLabel(founders.remaining)
          ? `Offre fondateurs : −30 % à vie. ${foundersPlacesLabel(founders.remaining)}.`
          : stripeEnabled() && founders && !founders.open
            ? ""
            : "L'offre fondateurs reste fermée tant que le paiement n'est pas ouvert."}
      </p>
      <div className="mt-8">
        <PlanPicker
          current={plan}
          comped={comped}
          discountPercent={session.billing?.free_until && session.billing.discount_percent != null && !comped ? session.billing.discount_percent : null}
        />
      </div>
      <section className="mt-4 rounded-3xl border border-line bg-paper p-6">
        <p className="text-sm text-muted">
          {session.vendor?.business_name ?? "Votre activité"}
          {trade ? ` · ${trade}` : ""}
        </p>
        <p className="mt-3 text-lg font-semibold">
          Votre formule : {access.reason === "trial" ? "Pro (essai 14 jours)" : planLabel(plan, comped && !session.billing?.tester_until)}
        </p>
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
        <div className="mt-6">
          <BillingControls
            enabled={stripeEnabled()}
            testMode={stripeTestMode()}
            hasCustomer={Boolean(session.billing?.stripe_customer_id)}
          />
        </div>
        {comped ? (
          <p className="mt-4 text-sm leading-6">
            Studio offert à vie. Les options payantes, comme une extension de stockage, restent facturées normalement.
          </p>
        ) : null}
        {stripeEnabled() && !comped ? (
          <form action={startSubscriptionCheckout} className="mt-4 grid gap-3">
            <input type="hidden" name="plan" value={plan} />
            <input type="hidden" name="interval" value="month" />
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="cgv" value="1" required />
              <span>
                J&apos;accepte les <Link href="/cgv">CGV d&apos;abonnement</Link>.
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" name="interval" value="month" className="rounded-full border border-line px-4 py-2 text-sm">
                Souscrire au mois
              </button>
              {BILLING_YEARLY_ENABLED ? (
                <button type="submit" name="interval" value="year" className="rounded-full border border-line px-4 py-2 text-sm">
                  Souscrire à l&apos;année
                </button>
              ) : null}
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
