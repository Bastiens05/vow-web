import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalSiteOrigin } from "@/lib/domain/ringlink-origin";

const shareTitle = "Conditions d'utilisation · Ringlink";
const origin = legalSiteOrigin();
const image = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";

export const metadata: Metadata = {
  title: { absolute: shareTitle },
  metadataBase: origin ? new URL(origin) : undefined,
  openGraph: { title: shareTitle, images: [{ url: image, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: shareTitle, images: [image] },
};

export default function TermsPage() {
  return (
    <LegalPage title="Conditions d'utilisation">
      <p>
        Les présentes conditions régissent l&apos;accès au service Ringlink, un espace en ligne qui relie un prestataire de mariage
        et les mariés autour d&apos;un même mariage : messages, documents, devis et factures. Elles sont proposées par Bastien Sellier,
        entrepreneur individuel (micro-entrepreneur), 45 Route de Cagnac, 33460 Arcins, France, SIRET 934 683 624 00019.
        TVA non applicable, article 293 B du CGI.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Compte</h2>
      <p>
        L&apos;inscription demande une adresse e-mail et un mot de passe d&apos;au moins 8 caractères. Le compte est personnel.
        Le prestataire choisit une formule (Essentiel, Pro ou Studio). Les mariés ne paient pas l&apos;accès au service.
        L&apos;essai, l&apos;offre testeur et l&apos;offre offerte sont décrits au moment de l&apos;invitation.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Contenu et factures</h2>
      <p>
        Chacun reste responsable des informations qu&apos;il dépose. Une facture émise est figée : son numéro, son montant,
        l&apos;identité du vendeur et le nom du client ne sont plus modifiés. Ringlink conserve ces factures le temps exigé par la loi,
        même après la suppression du compte. Le paiement de l&apos;abonnement, lorsqu&apos;il est ouvert, est traité par Stripe Payments Europe, Limited.
        Ringlink ne prélève pas de commission sur les prestations convenues entre le prestataire et les mariés.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Suppression et fin</h2>
      <p>
        Le compte se supprime depuis Réglages. La suppression retire les données du compte, sauf les factures déjà émises et les paiements
        qui y sont attachés. Le prestataire peut aussi cesser d&apos;utiliser une formule à tout moment. Le service peut être suspendu
        en cas d&apos;usage frauduleux ou d&apos;atteinte aux autres membres.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Propriété intellectuelle</h2>
      <p>
        Le site, le nom Ringlink, les textes de présentation et l&apos;interface appartiennent à l&apos;éditeur, ou sont utilisés avec l&apos;autorisation de leur auteur.
        Chacun conserve ses droits sur les contenus qu&apos;il dépose.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Responsabilité</h2>
      <p>
        Le service est proposé selon sa disponibilité. Aucune continuité ininterrompue n&apos;est garantie.
        Ringlink n&apos;est pas partie aux contrats conclus entre un prestataire et les mariés{"\u00A0"}: il ne négocie pas ces prestations et n&apos;encaisse pas leur prix.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Couples et prestataires</h2>
      <p>
        Les mariés utilisent le service en qualité de consommateurs. Les prestataires l&apos;utilisent dans le cadre de leur activité professionnelle.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Acceptation et modification</h2>
      <p>
        Les présentes conditions entrent en vigueur le 5 décembre 2026. Créer un compte ou utiliser le service vaut acceptation.
        L&apos;éditeur peut les modifier. La date de mise à jour figure sur cette page. L&apos;usage du service après cette date vaut acceptation de la version modifiée.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Droit applicable</h2>
      <p>
        Les conditions sont soumises au droit français. À défaut d&apos;accord amiable, les tribunaux compétents sont déterminés selon les règles légales,
        sous réserve des règles protectrices du consommateur. Pour un litige de consommation non résolu, le médiateur est SAS Médiation Professionnelle
        (<a className="underline" href="https://www.mediateur-consommation-smp.fr">mediateur-consommation-smp.fr</a>).
        Contact : <a className="underline" href="mailto:contact@bastiensellier.com">contact@bastiensellier.com</a>.
      </p>
      <p>Dernière mise à jour{"\u00A0"}: 5 décembre 2026.</p>
    </LegalPage>
  );
}
