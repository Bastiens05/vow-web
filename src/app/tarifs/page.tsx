import type { Metadata } from "next";
import Link from "next/link";
import { PLAN_OFFERS, PLAN_SUMMARIES, vendorSignupHref } from "@/lib/domain/plans";
import { formatHtEuros, foundersPriceCents } from "@/lib/domain/founders";
import { loadFoundersOffer } from "@/server/founders";
import { laterFeatureEnabled } from "@/lib/domain/release-flags";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Tarifs" };

export default async function TarifsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  if (!laterFeatureEnabled("tarifs")) notFound();
  const yearly = (await searchParams).periode === "an";
  const founders = await loadFoundersOffer();
  const open = Boolean(founders?.open);
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12">
      <p className="text-xs font-medium tracking-[0.22em] text-muted">RINGLINK</p>
      <h1 className="mt-3 text-4xl font-light tracking-tight">Tarifs</h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
        29 / 39 / 69 €. TVA non applicable, art. L.233-3 du CIBS. Essai Pro 14 jours, sans carte. Les mariés ne paient jamais.
      </p>
      <div className="mt-6 flex gap-3 text-sm">
        <Link href="/tarifs" className={!yearly ? "underline underline-offset-4" : "text-muted"}>
          Mensuel
        </Link>
        <Link href="/tarifs?periode=an" className={yearly ? "underline underline-offset-4" : "text-muted"}>
          Annuel
        </Link>
      </div>
      {founders ? (
        <p className="mt-6 max-w-2xl text-sm leading-6">
          {founders.open
            ? `Offre fondateurs : −30 % à vie pour les 20 premiers prestataires payants. ${founders.remaining} place${founders.remaining > 1 ? "s" : ""} restante${founders.remaining > 1 ? "s" : ""}.`
            : "L'offre fondateurs est close. Les 20 places sont prises."}
        </p>
      ) : (
        <p className="mt-6 max-w-2xl text-sm leading-6 text-muted">Le compteur des places fondateurs s&apos;affiche dès que le décompte serveur est disponible.</p>
      )}
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {PLAN_OFFERS.map((plan) => {
          const list = yearly ? plan.yearlyCents : plan.cents;
          const pay = foundersPriceCents(list, open);
          return (
            <li key={plan.id} className="rounded-3xl border border-line bg-paper p-6">
              <p className="text-sm text-muted">{plan.label}</p>
              <p className="mt-3 text-3xl font-light tracking-tight">
                {formatHtEuros(pay)}
                <span className="text-base text-muted">{yearly ? " / an" : " / mois"}</span>
              </p>
              {open ? <p className="mt-2 text-sm text-muted">Tarif public {formatHtEuros(list)}{yearly ? " / an" : " / mois"}.</p> : null}
              <p className="mt-4 text-sm leading-6 text-muted">{PLAN_SUMMARIES[plan.id]}</p>
              <Link href={vendorSignupHref(plan.id)} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-ink px-5 text-sm text-ivory">
                Commencer
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-10 text-sm leading-6 text-muted">
        <Link href="/cgv" className="underline underline-offset-4">
          CGV d&apos;abonnement
        </Link>
        {" · "}
        <Link href="/inscription?role=vendor&plan=pro" className="underline underline-offset-4">
          Essai Pro 14 jours, sans carte
        </Link>
      </p>
    </div>
  );
}
