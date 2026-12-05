import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/layout/account-nav";
import { ContactFormLink } from "@/components/account/contact-form-link";
import { OffersEditor } from "@/components/vendor/offers-editor";
import { PhotoManager } from "@/components/vendor/photo-manager";
import { ProfileForm } from "@/components/vendor/profile-form";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { factsFromVendor, profileScore, sectionComplete } from "@/lib/domain/onboarding";
import { getVendorEditor } from "@/server/data";
import { requireSession } from "@/server/session";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Ma vitrine" };

export default async function ProfilePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const { vendor, offers, photos } = await getVendorEditor(session.userId);
  const facts = factsFromVendor(vendor, photos.length);
  const score = facts ? profileScore(facts) : null;
  const sections = facts ? sectionComplete(facts) : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <AccountNav admin={session.isAdmin} />
      <PageHeader
        eyebrow="Vitrine"
        title="Votre page publique"
        description="Ce que les couples voient avant même d'être invités dans un mariage."
        actions={
          vendor?.published ? (
            <ButtonLink href={`/p/${vendor.slug}`} variant="secondary">
              Voir la page
            </ButtonLink>
          ) : null
        }
      />
      {score ? (
        <Card className="mb-6">
          <p className="text-sm text-muted">Profil complet à {score.percent} %</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">{score.next?.action ?? "Votre profil est complet"}</h2>
          {score.next ? (
            <div className="mt-4">
              <ButtonLink href={score.next.href}>{score.next.button}</ButtonLink>
            </div>
          ) : null}
        </Card>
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
        {vendor ? <ContactFormLink url={`${siteUrl()}/demande/${vendor.slug}`} /> : <p className="text-sm text-muted">Le contact public se règle dans Identité.</p>}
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
  );
}

function Fold({ title, done, children }: { title: string; done: boolean; children: ReactNode }) {
  return (
    <details className="border-b border-line py-2">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-lg font-medium">
        <span>{title}</span>
        {done ? <span className="text-sm text-ok">✓</span> : null}
      </summary>
      <div className="pb-4 pt-2">{children}</div>
    </details>
  );
}
