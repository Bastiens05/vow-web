import type { Metadata } from "next";
import Link from "next/link";
import { FOUNDER_OFFER, FREE_OFFER, PLAN_OFFERS, PLAN_SUMMARIES, featuresIntroducedIn, vendorSignupHref } from "@/lib/domain/plans";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = { title: "Tarifs" };

export default function TarifsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-16 text-ink">
      <p className="text-xs font-semibold tracking-[0.28em] text-muted">TARIFS</p>
      <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Gratuit pour les couples. Simple pour les prestataires.</h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-muted">
        Les couples ne paient rien, et Ringlink ne prend aucune commission. Les prestataires commencent par 14 jours de Pro, sans carte.
      </p>
      <ul className="mt-12 grid gap-4 lg:grid-cols-3">
        <li className="flex h-full flex-col rounded-3xl border border-line bg-paper p-6">
          <p className="text-sm font-medium">{FREE_OFFER.label}</p>
          <p className="mt-4 text-4xl font-semibold tracking-tight">{FREE_OFFER.price}</p>
          <p className="mt-4 text-sm leading-6 text-muted">{FREE_OFFER.summary}</p>
          <Link href="/inscription?role=vendor" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-ivory">
            Commencer
          </Link>
        </li>
        {PLAN_OFFERS.map((plan) => (
          <li key={plan.id} className={`flex h-full flex-col rounded-3xl border p-6 ${plan.id === "pro" ? "border-ink bg-ink text-ivory" : "border-line bg-paper"}`}>
            <p className="text-sm font-medium">{plan.label}</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight">{plan.price}</p>
            {plan.annualPrice ? <p className={`mt-2 text-sm ${plan.id === "pro" ? "text-ivory/75" : "text-muted"}`}>ou {plan.annualPrice}</p> : null}
            <p className={`mt-4 text-sm leading-6 ${plan.id === "pro" ? "text-ivory/75" : "text-muted"}`}>{PLAN_SUMMARIES[plan.id]}</p>
            <ul className="mt-6 flex-1 space-y-2 text-sm">
              {featuresIntroducedIn(plan.id).map((item) => (
                <li key={item.key}>{item.title}</li>
              ))}
            </ul>
            <Link
              href={vendorSignupHref(plan.id)}
              className={`mt-8 inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-medium ${plan.id === "pro" ? "bg-ivory text-ink" : "bg-ink text-ivory"}`}
            >
              Choisir {plan.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-xl text-sm leading-6 text-muted">Tarif fondateur : {FOUNDER_OFFER.text} Le couple reste gratuit.</p>
      <p className="mt-4 text-sm">
        <Link href="/inscription?role=couple" className="underline">
          Créer un espace mariage
        </Link>
      </p>
      <p className="mt-6 text-sm text-muted">
        Contact : <a className="underline" href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
        {" · "}
        <Link href="/cgu" className="underline">CGU</Link>
        {" · "}
        <Link href="/confidentialite" className="underline">Politique de confidentialité</Link>
      </p>
    </main>
  );
}
