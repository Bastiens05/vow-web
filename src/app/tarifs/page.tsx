import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { VAT_EXEMPT_MENTION } from "@/lib/domain/finance";
import { FOUNDER_OFFER, PLAN_OFFERS, PLAN_SUMMARIES, featuresIntroducedIn, vendorSignupHref } from "@/lib/domain/plans";

export const metadata: Metadata = { title: "Tarifs" };

export default function TarifsPage() {
  const pro = PLAN_OFFERS.find((plan) => plan.id === "pro");
  const equipe = PLAN_OFFERS.find((plan) => plan.id === "studio");
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 text-ink">
      <header className="mb-10 flex items-center justify-between gap-3">
        <Link href="/" aria-label="Ringlink"><Logo /></Link>
        <Link href="/connexion" className="inline-flex min-h-11 items-center rounded-full border border-[#121417] bg-[#F6F1E8] px-4 text-sm font-medium text-[#121417]">Se connecter</Link>
      </header>
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Tarifs</h1>
      <div className="mt-6 max-w-xl space-y-2 text-base leading-7">
        <p>Les couples ne paient rien, et Ringlink ne prend aucune commission.</p>
        <p>Gratuit : un seul mariage au total. Pro : {pro?.price ?? "19 €/mois"}, avec 14 jours d&apos;essai sans carte.</p>
        <p>Fondateur : {FOUNDER_OFFER.text}</p>
      </div>
      <ul className="mt-12 grid gap-4 lg:grid-cols-3">
        <li className="flex h-full flex-col rounded-3xl border border-line bg-paper p-6">
          <p className="text-sm font-medium">Gratuit</p>
          <p className="mt-4 text-4xl font-semibold tracking-tight">0 €</p>
          <p className="mt-4 text-sm leading-6 text-muted">Un seul mariage au total.</p>
          <Link href="/inscription?role=vendor" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-ivory">
            Commencer
          </Link>
        </li>
        {pro ? (
          <li className="flex h-full flex-col rounded-3xl border border-ink bg-ink p-6 text-ivory">
            <p className="text-sm font-medium">Pro</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight">{pro.price}</p>
            {pro.annualPrice ? <p className="mt-2 text-sm text-ivory/75">ou {pro.annualPrice}</p> : null}
            <p className="mt-4 text-sm leading-6 text-ivory/75">14 jours d&apos;essai, sans carte.</p>
            <ul className="mt-6 flex-1 space-y-2 text-sm leading-6">
              <li>{PLAN_SUMMARIES.pro}</li>
              {featuresIntroducedIn("pro").map((item) => (
                <li key={item.key}>{item.text}</li>
              ))}
            </ul>
            <Link href={vendorSignupHref("pro")} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-ivory px-5 text-sm font-medium text-ink">
              Choisir Pro
            </Link>
          </li>
        ) : null}
        {equipe ? (
          <li className="flex h-full flex-col rounded-3xl border border-line bg-paper p-6">
            <p className="text-sm font-medium">Équipe</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight">{equipe.price}</p>
            <p className="mt-4 text-sm leading-6 text-muted">
              Équipe, {equipe.price} : tout le Pro, plus les personnes qui vous aident le jour J.
            </p>
            <Link href={vendorSignupHref("studio")} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-ivory">
              Choisir Équipe
            </Link>
          </li>
        ) : null}
      </ul>
      <p className="mt-8 max-w-xl text-sm leading-6 text-muted">
        {VAT_EXEMPT_MENTION}. Sans engagement.
      </p>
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
