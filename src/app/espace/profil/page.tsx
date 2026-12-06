import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ContactFormLink } from "@/components/account/contact-form-link";
import { OffersEditor } from "@/components/vendor/offers-editor";
import { PhotoManager } from "@/components/vendor/photo-manager";
import { ProfileForm } from "@/components/vendor/profile-form";
import { ButtonLink } from "@/components/ui/button";
import { factsFromVendor, profileScore, sectionComplete } from "@/lib/domain/onboarding";
import { getVendorEditor } from "@/server/data";
import { requireSession } from "@/server/session";
import { requestSiteUrl } from "@/server/site-url";

export const metadata: Metadata = { title: "Ma vitrine" };

export default async function ProfilePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const { vendor, offers, photos } = await getVendorEditor(session.userId);
  const facts = factsFromVendor(vendor, photos.length);
  const score = facts ? profileScore(facts) : null;
  const sections = facts ? sectionComplete(facts) : null;

  return (
    <div className="min-h-dvh bg-ivory text-ink">
    <div className="mx-auto w-full max-w-6xl px-4 pb-6 pt-4 sm:px-6">
      <nav aria-label="Réglages" className="flex flex-wrap gap-2">
        <NightLink href="/reglages">Profil</NightLink>
        <NightLink href="/espace/profil" current>Ma vitrine</NightLink>
        <NightLink href="/abonnement">Abonnement</NightLink>
        {session.isAdmin ? <NightLink href="/admin">Admin</NightLink> : null}
      </nav>
      <header className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">Vitrine</p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Votre page publique</h1>
        </div>
        {vendor?.published ? (
          <ButtonLink href={`/p/${vendor.slug}`} variant="secondary">
            Voir la page
          </ButtonLink>
        ) : null}
      </header>
      {score ? (
        <section className="mt-5 rounded-3xl border border-line px-5 py-4">
          <p className="text-sm text-muted">Profil complet à {score.percent} %</p>
          <h2 className="mt-1 text-2xl font-medium tracking-tight">{score.next?.action ?? "Votre profil est complet"}</h2>
          {score.next ? (
            <div className="mt-3">
              <ButtonLink href={score.next.href}>{score.next.button}</ButtonLink>
            </div>
          ) : null}
        </section>
      ) : null}
      <Fold title="Identité" done={Boolean(sections?.identite)}>
        <ProfileForm vendor={vendor} />
      </Fold>
      <Fold title="Zone" done={Boolean(sections?.zone)}>
        <p className="text-sm text-muted">La ville et la zone se règlent dans Identité. Il n&apos;existe pas de colonne « rayon ».</p>
      </Fold>
      <Fold title="Photos" done={Boolean(sections?.photos)}>
        {vendor ? <PhotoManager vendorId={vendor.id} userId={session.userId} photos={photos} /> : <p className="text-sm text-muted">Enregistrez d&apos;abord le nom commercial.</p>}
      </Fold>
      <Fold title="Tarifs" done={Boolean(sections?.tarifs)}>
        {vendor ? <OffersEditor offers={offers} category={vendor.category} /> : <p className="text-sm text-muted">Le tarif de départ est dans Identité.</p>}
      </Fold>
      <Fold title="Contact" done={Boolean(sections?.contact)}>
        {vendor ? <ContactFormLink url={`${await requestSiteUrl()}/demande/${vendor.slug}`} /> : <p className="text-sm text-muted">Le contact public se règle dans Identité.</p>}
      </Fold>
      <Fold title="Infos avancées" done={Boolean(sections?.avancees)}>
        <p className="text-sm text-muted">Lien public, présentation, publication et demandes. Ces champs sont dans Identité, plus le lien ci-dessous.</p>
        {vendor ? (
          <div className="mt-3">
            <ButtonLink href="/demandes" variant="ghost">Voir les demandes</ButtonLink>
          </div>
        ) : null}
      </Fold>
    </div>
    </div>
  );
}

function NightLink({ href, children, current = false }: { href: string; children: ReactNode; current?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm ${current ? "bg-ink font-medium text-ivory" : "border border-line text-ink"}`}
    >
      {children}
    </Link>
  );
}

function Fold({ title, done, children }: { title: string; done: boolean; children: ReactNode }) {
  return (
    <details className="border-b border-line py-1">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-lg">
        <span>{title}</span>
        {done ? <span className="text-sm text-[#3dd68c]">✓</span> : null}
      </summary>
      <div className="pb-3 pt-1 text-ink">{children}</div>
    </details>
  );
}
