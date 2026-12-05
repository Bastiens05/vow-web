import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalSiteOrigin } from "@/lib/domain/ringlink-origin";

const shareTitle = "Confidentialité · Ringlink";
const origin = legalSiteOrigin();
const image = origin ? `${origin}/ringlink/opengraph-image` : "/ringlink/opengraph-image";

export const metadata: Metadata = {
  title: { absolute: shareTitle },
  metadataBase: origin ? new URL(origin) : undefined,
  openGraph: { title: shareTitle, images: [{ url: image, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: shareTitle, images: [image] },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Confidentialité">
      <p>
        Le responsable du traitement est Bastien Sellier, entrepreneur individuel (micro-entrepreneur), 45 Route de Cagnac, 33460 Arcins, France,
        joignable à <a className="underline" href="mailto:contact@bastiensellier.com">contact@bastiensellier.com</a>.
        Ringlink traite des données pour créer les comptes, faire fonctionner l&apos;espace de mariage et, lorsque le paiement est ouvert, encaisser l&apos;abonnement.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Données utilisées</h2>
      <p>
        Identité et contact (nom, e-mail, téléphone), informations du mariage (prénoms, date, lieu), messages, fichiers déposés,
        devis, factures et paiements enregistrés, données de connexion. Le mot de passe n&apos;est pas lisible par Ringlink : il est géré par le service d&apos;authentification.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Sous-traitants</h2>
      <p>
        L&apos;application est hébergée par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.
        Vercel est certifié au EU-U.S. Data Privacy Framework. Son accord de traitement prévoit aussi les clauses contractuelles types de la Commission européenne (décision 2021/914).
      </p>
      <p>
        La base de données, l&apos;authentification et les fichiers sont traités par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513.
        Les données peuvent être stockées aux États-Unis et à Singapour. Ces transferts sont encadrés par les clauses contractuelles types approuvées par la Commission européenne, incorporées à l&apos;accord de traitement de Supabase.
      </p>
      <p>
        Le paiement de l&apos;abonnement, lorsqu&apos;il est ouvert, est traité par Stripe Payments Europe, Limited, One Wilton Park, Wilton Place, Dublin 2, D02 FX04, Irlande.
        Les données personnelles transférées aux États-Unis sont reçues par Stripe, LLC dans le cadre du EU-U.S. Data Privacy Framework.
        À défaut, les clauses contractuelles types de la Commission européenne s&apos;appliquent.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Durées</h2>
      <p>
        Les données du compte sont effacées ou anonymisées à la suppression du compte. Les factures émises et les paiements qui les justifient
        sont conservés dix ans, comme l&apos;exigent les obligations comptables françaises. Les journaux techniques sont conservés 12 mois.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Droits</h2>
      <p>
        Vous pouvez demander l&apos;accès, la rectification, l&apos;effacement, la limitation, l&apos;opposition et la portabilité à contact@bastiensellier.com.
        Une facture déjà émise ne peut pas être effacée avant le délai légal. Vous pouvez saisir la CNIL{"\u00A0"}:{" "}
        <a className="underline" href="https://www.cnil.fr">cnil.fr</a>.
        La suppression du compte se fait aussi directement dans Réglages.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Bases légales</h2>
      <p>
        Le compte, l&apos;espace de mariage, les messages, les documents et les devis sont traités pour l&apos;exécution du contrat.
        La conservation des factures et des paiements répond à une obligation légale.
        Un traitement qui n&apos;est ni nécessaire au contrat ni imposé par la loi n&apos;est fait qu&apos;avec le consentement de la personne.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Cookies</h2>
      <p>
        Ringlink n&apos;utilise que des cookies strictement nécessaires au fonctionnement du service, par exemple pour maintenir une session lorsqu&apos;un compte est ouvert.
        Aucun cookie publicitaire n&apos;est déposé, et aucun cookie de mesure d&apos;audience fourni par un tiers.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Partage dans le mariage</h2>
      <p>
        Les messages, documents et devis déposés dans un mariage sont accessibles au couple et aux prestataires invités dans cet espace, selon le rôle de chacun.
      </p>
      <h2 className="pt-4 text-xl font-semibold">Visites de la page d&apos;accueil</h2>
      <p>
        Une simple visite de la page d&apos;accueil n&apos;ouvre pas de compte. L&apos;hébergeur Vercel conserve des journaux techniques, qui peuvent contenir l&apos;adresse IP.
        Ces journaux suivent la durée indiquée ci-dessus.
      </p>
      <p>Dernière mise à jour{"\u00A0"}: 5 décembre 2026.</p>
    </LegalPage>
  );
}
