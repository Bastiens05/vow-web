import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPhoneDisplay } from "@/lib/domain/legal";
import { legalSiteOrigin } from "@/lib/domain/ringlink-origin";

const shareTitle = "Mentions légales · Ringlink";
const origin = legalSiteOrigin();
const image = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";

export const metadata: Metadata = {
  title: { absolute: shareTitle },
  metadataBase: origin ? new URL(origin) : undefined,
  openGraph: { title: shareTitle, images: [{ url: image, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: shareTitle, images: [image] },
};

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <p>
        Éditeur : Bastien Sellier, entrepreneur individuel (micro-entrepreneur), 45 Route de Cagnac, 33460 Arcins, France.
        SIRET 934 683 624 00019. TVA non applicable, article 293 B du CGI.
      </p>
      <p>Directeur de la publication : Bastien Sellier.</p>
      <p>
        Contact : <a className="underline" href="mailto:contact@bastiensellier.com">contact@bastiensellier.com</a>.
      </p>
      <p>Téléphone{"\u00A0"}: {legalPhoneDisplay()}.</p>
      <p>
        Hébergement de l&apos;application : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.
        Téléphone{"\u00A0"}: +1 559 288 7060.
        Hébergement des données, de l&apos;authentification et des fichiers : Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513.
      </p>
      <p>
        Paiement de l&apos;abonnement, lorsqu&apos;il est ouvert : Stripe Payments Europe, Limited, One Wilton Park, Wilton Place, Dublin 2, D02 FX04, Irlande.
        Ringlink n&apos;encaisse pas les prestations convenues entre le prestataire et les mariés.
      </p>
      <p>
        Médiateur de la consommation : SAS Médiation Professionnelle.
        Site : <a className="underline" href="https://www.mediateur-consommation-smp.fr">mediateur-consommation-smp.fr</a>.
        Le recours au médiateur est ouvert aux clients consommateurs, après une réclamation écrite restée sans solution.
      </p>
      <p>
        Le service est soumis au droit français. À défaut d&apos;accord amiable, les tribunaux compétents sont déterminés selon les règles légales.
      </p>
      <p>Dernière mise à jour{"\u00A0"}: 5 décembre 2026.</p>
    </LegalPage>
  );
}
