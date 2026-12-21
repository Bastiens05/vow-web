import type { Metadata } from "next";
import { AccountNav } from "@/components/layout/account-nav";
import { redirect } from "next/navigation";
import { BillingControls, PlanPicker } from "@/app/abonnement/offer";
import { effectiveTrialEnd, trialEndIso } from "@/lib/domain/billing";
import { currentFormulaLabel, effectiveVendorPlan, FOUNDER_OFFER, testerOfferLabel, trialFormulaNote } from "@/lib/domain/plans";
import { formatLongDate } from "@/lib/domain/format";
import { sessionAccess } from "@/server/access";
import { categoryLabel } from "@/lib/domain/categories";
import { requireSession } from "@/server/session";
import { stripeEnabled, stripeTestMode } from "@/server/stripe";
import { BillingIdentityForm } from "@/components/vendor/billing-desk";
import { loadBillingIdentity } from "@/server/billing-documents";

export const metadata: Metadata = { title: "Abonnement" };

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ paiement?: string; regle?: string }>;
}) {
  const query = await searchParams;
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const plan = effectiveVendorPlan(session.billing?.plan);
  const comped = Boolean(session.billing?.comped);
  const access = sessionAccess(session);
  const trialEnd = effectiveTrialEnd(session.billing?.trial_ends_at, session.vendor?.created_at ?? session.profile.created_at) ?? trialEndIso(session.vendor?.created_at ?? session.profile.created_at);
  const trade = session.vendor ? categoryLabel(session.vendor.category) : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 lg:py-12">
      <AccountNav admin={session.isAdmin} />
      <p className="text-xs font-medium text-gold-deep">Prestataires</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Les formules.</h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-muted">
        Gratuit, puis Pro à 19 €/mois ou 190 €/an, et Équipe à 39 €/mois. Les couples restent gratuits, sans commission.{" "}
        {stripeEnabled() ? "Carte et prélèvement SEPA." : "Le paiement en ligne reste fermé."}
      </p>
      {access.reason === "trial" ? (
        <p className="mt-4 text-sm">Fin de l&apos;essai Pro : {formatLongDate(trialEnd)}. Aucune carte n&apos;est demandée avant.</p>
      ) : null}
      {session.vendor ? <BillingIdentityForm identity={await loadBillingIdentity(session.vendor.id)} /> : null}
      {access.reason === "gratuit" ? (
        <p className="mt-4 text-sm">L&apos;essai est terminé. Vous êtes sur l&apos;offre Gratuite : un seul mariage au total. Un mariage terminé reste consultable.</p>
      ) : null}
      {access.reason === "complimentary" ? <p className="mt-4 text-sm">Accès offert à vie. Pro complet, sans limite.</p> : null}
      <div className="mt-8">
        <PlanPicker
          current={plan}
          comped={comped}
          discountPercent={session.billing?.free_until && session.billing.discount_percent != null && !comped ? session.billing.discount_percent : null}
          trial={access.reason === "trial"}
        />
      </div>
      <section className="mt-4 rounded-3xl border border-line bg-paper p-6">
        <p className="text-sm text-muted">
          {session.vendor?.business_name ?? "Votre activité"}
          {trade ? ` · ${trade}` : ""}
        </p>
        <p className="mt-3 text-lg font-semibold">Votre formule : {currentFormulaLabel({ plan, trial: access.reason === "trial", comped: comped && !session.billing?.tester_until })}</p>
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
                ? trialFormulaNote(access.daysLeft)
                : access.reason === "gratuit"
                  ? "Offre Gratuite : un seul mariage au total. Un mariage terminé reste en lecture seule."
                : access.reason === "complimentary"
                  ? "Accès offert à vie."
                : access.reason === "tester"
                  ? "Accès test, sans date de fin."
                  : access.reason === "active"
                    ? "Abonnement en cours."
                    : access.reason === "admin"
                      ? "Compte administrateur : l'accès n'est pas limité."
                      : "L'essai est terminé. Vos mariages restent enregistrés."}
          </p>
        )}
        {query.paiement === "indisponible" ? (
          <p className="mt-3 text-sm">Le paiement n&apos;a pas pu s&apos;ouvrir. Réessayez plus tard.</p>
        ) : null}
        {query.paiement === "client" ? (
          <p className="mt-3 text-sm">Ajoutez d&apos;abord un moyen de paiement.</p>
        ) : null}
        {query.regle === "1" ? <p className="mt-3 text-sm">Moyen de paiement enregistré.</p> : null}
        <p className="mt-4 text-sm leading-6">Tarif fondateur : {FOUNDER_OFFER.text}</p>
        <div className="mt-6">
          <BillingControls
            enabled={stripeEnabled()}
            testMode={stripeTestMode()}
            hasCustomer={Boolean(session.billing?.stripe_customer_id)}
          />
        </div>
      </section>
    </div>
  );
}
