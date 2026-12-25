import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

const shareTitle = "Mentions légales · Ringlink";

export const metadata: Metadata = {
  title: { absolute: shareTitle },
  openGraph: { title: shareTitle, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: shareTitle, images: ["/og.png"] },
};

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <p>
        Éditeur : Bastien Sellier, personne physique, service gratuit sans activité commerciale pendant la bêta.
        Directeur de la publication : Bastien Sellier.
      </p>
      <p>
        Contact : <a className="underline" href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>
      <p>
        Conformément à l&apos;article 6-III-2 de la LCEN, l&apos;éditeur, personne physique non professionnelle, a choisi de préserver son anonymat ; ses coordonnées ont été communiquées à l&apos;hébergeur.
      </p>
      <p>
        Hébergement de l&apos;application : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis.
        Site : <a className="underline" href="https://vercel.com">vercel.com</a>.
        Hébergement des données, de l&apos;authentification et des fichiers : Supabase, projet situé dans la région Paris.
      </p>
      <p>
        Paiement de l&apos;abonnement, lorsqu&apos;il est ouvert : Stripe Payments Europe, Limited.
        Ringlink n&apos;encaisse pas les prestations convenues entre le prestataire et les mariés.
      </p>
      <p>
        Le service est soumis au droit français. À défaut d&apos;accord amiable, les tribunaux compétents sont déterminés selon les règles légales.
      </p>
      <p>Dernière mise à jour : 6 décembre 2026.</p>
    </LegalPage>
  );
}
