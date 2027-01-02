import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PLAN_OFFERS, planCardFeatures, vendorSignupHref, type VendorPlan } from "@/lib/domain/plans";
import { FOUNDERS_OPENING_NOTE, formatPriceEuros, founderCheckoutEligible, foundersPlacesLabel, foundersPriceCents } from "@/lib/domain/founders";
import { normalizeReferralCode, referralSignupHref } from "@/lib/domain/referral";
import { loadFoundersOffer } from "@/server/founders";
import { getSession } from "@/server/session";
import { paymentsOpenFor, stripeTestMode, tarifsPaymentsOpen } from "@/server/stripe";
import { startSubscriptionCheckout, openBillingPortal } from "@/server/actions/billing";
import { BILLING_YEARLY_ENABLED } from "@/lib/domain/stripe-billing";

export const metadata: Metadata = { title: "Tarifs" };
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const SAGE_BUTTON = "mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#6b7f62] px-5 text-sm text-white";

export default async function TarifsPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string; parrain?: string; paiement?: string; cgv?: string; regle?: string; session_id?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const yearly = BILLING_YEARLY_ENABLED && query.periode === "an";
  const referral = normalizeReferralCode(query.parrain);
  const founders = await loadFoundersOffer();
  const session = await getSession().catch(() => null);
  if (session?.vendor && query.session_id && paymentsOpenFor({ email: session.email ?? session.profile.email, isAdmin: session.isAdmin })) {
    const { syncVendorBillingFromStripe } = await import("@/server/stripe-sync");
    await syncVendorBillingFromStripe({
      vendorId: session.vendor.id,
      customerId: session.billing?.stripe_customer_id ?? null,
      sessionId: query.session_id,
      email: session.email ?? session.profile.email,
    });
  }
  const vendor = session?.profile.role === "vendor" ? session : null;
  const forfeited = Boolean(vendor?.billing && "founder_forfeited" in vendor.billing && vendor.billing.founder_forfeited);
  const stripeReady = tarifsPaymentsOpen(
    session ? { email: session.email ?? session.profile.email, isAdmin: session.isAdmin } : null,
  );
  const founderEligible = Boolean(vendor && founderCheckoutEligible({
    betaTester: Boolean(vendor.billing && "beta_tester" in vendor.billing && vendor.billing.beta_tester),
    discountPercent: vendor.billing?.discount_percent ?? null,
    forfeited,
    seatsOpen: Boolean(founders?.open),
  }));
  const open = stripeReady && Boolean(founders?.open) && !forfeited && founderEligible;
  const placesLabel = open && founders ? foundersPlacesLabel(founders.remaining) : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12">
      <p className="text-xs font-medium tracking-[0.22em] text-muted">RINGLINK</p>
      <h1 className="mt-3 text-4xl font-light tracking-tight">Tarifs</h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
        {yearly ? "290 / 390 / 690 € par an, deux mois offerts." : "29 / 39 / 69 € par mois."} TVA non applicable, art. L.233-3 du CIBS. Essai Pro d&apos;un mois, sans carte. Les mariés ne paient jamais.
      </p>
      {stripeTestMode() && stripeReady ? (
        <p className="mt-4 inline-flex rounded-full border border-line bg-paper px-3 py-1 text-sm">Mode test</p>
      ) : null}
      {BILLING_YEARLY_ENABLED ? (
        <div className="mt-6 flex gap-3 text-sm">
          <Link href={referral ? `/tarifs?parrain=${referral}` : "/tarifs"} className={!yearly ? "underline underline-offset-4" : "text-muted"}>
            Mensuel
          </Link>
          <Link
            href={referral ? `/tarifs?periode=an&parrain=${referral}` : "/tarifs?periode=an"}
            className={yearly ? "underline underline-offset-4" : "text-muted"}
          >
            Annuel
          </Link>
        </div>
      ) : null}
      {!founderEligible ? null : !stripeReady ? (
        <p className="mt-6 max-w-2xl text-sm leading-6">L&apos;offre fondateurs reste fermée tant que le paiement n&apos;est pas ouvert.</p>
      ) : placesLabel ? (
        <p className="mt-6 max-w-2xl text-sm leading-6">
          Offre fondateurs : −30 % à vie pour les 20 testeurs du programme, tant que l&apos;abonnement continue. {placesLabel}.
        </p>
      ) : founders && !founders.open ? null : (
        <p className="mt-6 max-w-2xl text-sm leading-6 text-muted">Le compteur des places fondateurs s&apos;affiche dès que le décompte serveur est disponible.</p>
      )}
      {open ? (
        <>
          <p className="mt-3 max-w-2xl text-sm leading-6">Vous perdez la remise fondateurs de −30 % si vous résiliez.</p>
          <p className="mt-3 max-w-2xl text-sm leading-6">{FOUNDERS_OPENING_NOTE}.</p>
        </>
      ) : null}
      {referral ? (
        <p className="mt-3 max-w-2xl text-sm leading-6">Parrainage : code {referral}. Un mois est offert au parrain dès votre premier abonnement.</p>
      ) : (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          Parrainage : un mois offert pour chaque prestataire recommandé qui s&apos;abonne. Le lien se trouve dans Réglages, Abonnement.
        </p>
      )}
      {query.cgv === "1" ? <p className="mt-3 text-sm">Acceptez les CGV avant le paiement.</p> : null}
      {query.paiement === "indisponible" || query.paiement === "bientot" ? <p className="mt-3 text-sm">Paiement bientôt disponible.</p> : null}
      {query.paiement === "offre" ? <p className="mt-3 text-sm">Pendant les 3 mois offerts, aucun paiement n&apos;est prélevé. Vous choisirez une formule à la fin.</p> : null}
      {query.regle === "1" ? <p className="mt-3 text-sm">Abonnement enregistré.</p> : null}
      {!stripeReady ? (
        <p className="mt-4 max-w-2xl text-sm leading-6">Paiement bientôt disponible. Aucun paiement n&apos;est prélevé. L&apos;offre fondateurs reste fermée tant que le paiement n&apos;est pas ouvert.</p>
      ) : null}
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {PLAN_OFFERS.map((plan) => {
          const list = yearly ? plan.yearlyCents : plan.cents;
          return (
            <li key={plan.id} className="rounded-3xl border border-line bg-paper p-6">
              <p className="text-sm text-muted">{plan.label}</p>
              <p className="mt-3 text-3xl font-light tracking-tight">
                {formatPriceEuros(list)}
                <span className="text-base text-muted">{yearly ? " / an" : " / mois"}</span>
              </p>
              {open ? (
                <p className="mt-2 text-sm text-muted">
                  Tarif fondateur {formatPriceEuros(foundersPriceCents(list, true))}
                  {yearly ? " / an" : " / mois"}.
                </p>
              ) : null}
              <ul className="mt-4 space-y-1 text-sm leading-6">
                {planCardFeatures(plan.id).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {vendor ? (
                vendor.billing?.comped ? (
                  <button type="button" disabled className={`${SAGE_BUTTON} cursor-not-allowed opacity-60`}>
                    Formule offerte
                  </button>
                ) : stripeReady ? (
                  <SubscribePlan plan={plan.id} yearly={yearly} />
                ) : (
                  <button type="button" disabled className={`${SAGE_BUTTON} cursor-not-allowed opacity-60`}>
                    Paiement bientôt disponible
                  </button>
                )
              ) : (
                <Link
                  href={referral ? referralSignupHref(referral, plan.id) : vendorSignupHref(plan.id)}
                  className={SAGE_BUTTON}
                >
                  Choisir
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {stripeReady && vendor?.billing?.stripe_customer_id ? (
        <form action={openBillingPortal} className="mt-8">
          <button type="submit" className="rounded-full border border-[#6b7f62] px-5 py-3 text-sm text-[#6b7f62]">
            Résilier ou gérer l&apos;abonnement
          </button>
        </form>
      ) : null}
      <p className="mt-10 text-sm leading-6 text-muted">
        <Link href="/cgv" className="underline underline-offset-4">
          CGV d&apos;abonnement
        </Link>
        {" · "}
        <Link href="/inscription?role=vendor&formule=pro" className="underline underline-offset-4">
          Essai Pro d&apos;un mois, sans carte
        </Link>
        {" · "}
        <Link href="/devenir-testeur" className="underline underline-offset-4">
          Devenir testeur · 20 places
        </Link>
      </p>
    </div>
  );
}

function SubscribePlan({ plan, yearly }: { plan: VendorPlan; yearly: boolean }) {
  return (
    <form action={startSubscriptionCheckout} className="mt-6 grid gap-3">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="interval" value={yearly ? "year" : "month"} />
      <input type="hidden" name="retour" value="tarifs" />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="cgv" value="1" required />
        <span>
          J&apos;accepte les <Link href="/cgv">CGV</Link>.
        </span>
      </label>
      <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#6b7f62] px-5 text-sm text-white">
        Souscrire
      </button>
    </form>
  );
}
