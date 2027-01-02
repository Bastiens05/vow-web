import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { PLAN_OFFERS, PLAN_SUMMARIES } from "@/lib/domain/plans";
import { BILLING_YEARLY_ENABLED } from "@/lib/domain/stripe-billing";
import { legalRegistrationLine } from "@/lib/legal-config";
import { stripeTestMode } from "@/server/stripe";

export const metadata: Metadata = { title: "Conditions générales d'utilisation" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TermsPage() {
  await connection();
  const testMode = stripeTestMode();
  return (
    <LegalScreen title="Conditions générales d'utilisation">
      <p>
        Version du 6 décembre 2026, mise à jour le 1er janvier 2027. Service accessible à l&apos;adresse{" "}
        <a href="https://ringlink.fr">https://ringlink.fr</a>.
      </p>
      <p>
        Ces conditions s&apos;appliquent à la phase de bêta. Elles ne constituent pas un avis juridique. Pendant la bêta,
        l&apos;adresse légale est Bastien Sellier EI, 33 rue de la Chaussée d&apos;Antin, 75009 Paris. Contact :{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Mentions légales</h2>
      <p>
        Conformément à la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie numérique :
      </p>
      <p>
        <strong>Éditeur du service</strong>
        <br />
        Bastien Sellier EI
        <br />
        {legalRegistrationLine()}
        <br />
        33 rue de la Chaussée d&apos;Antin, 75009 Paris
        <br />
        Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
        <br />
        Directeur de la publication : Bastien Sellier
      </p>
      <p>
        L&apos;adresse publiée est l&apos;adresse de domiciliation. Aucun numéro de téléphone n&apos;est publié.
      </p>
      <p>
        <strong>Hébergeur</strong>
        <br />
        Vercel Inc. Site : <a href="https://vercel.com">https://vercel.com</a>. Les fonctions serveur de
        l&apos;application sont configurées sur la région de Paris.
      </p>
      <p>
        La base de données et le stockage des fichiers sont fournis par Supabase, projet situé dans la région Paris. Voir
        la <Link href="/confidentialite">politique de confidentialité</Link> pour le détail des sous-traitants.
      </p>

      <h2>1. Objet</h2>
      <p>
        Ringlink est une application web destinée aux prestataires de mariage, en premier lieu les photographes, et aux
        couples. Elle permet, pour un mariage donné, de se retrouver au même endroit : messages, documents, informations
        pratiques, liste d&apos;invités, déroulé du jour J, galerie privée, sélection d&apos;album et échanges liés à la
        préparation.
      </p>
      <p>
        L&apos;éditeur ne devient pas partie aux contrats conclus entre un couple et un prestataire. Ringlink est un outil
        d&apos;organisation, pas un mandataire.
      </p>

      <h2>2. Compte</h2>
      <p>
        Un compte se crée avec une adresse e-mail et un mot de passe. Vous êtes responsable de la confidentialité de vos
        identifiants et des actions réalisées depuis votre compte. Vous vous engagez à fournir des informations exactes.
        Un couple rejoint un mariage par invitation liée à son e-mail.
      </p>

      <h2>3. Gratuité pour les couples, offres prestataires et essai</h2>
      <p>
        L&apos;application est gratuite pour les couples. Aucune commission n&apos;est prélevée sur les prestations.
      </p>
      <p>
        Le prestataire peut souscrire une offre payante. Les prix affichés sont 29 / 39 / 69 €, TVA non applicable, art. L.233-3 du CIBS :
      </p>
      <ul>
        <li>Gratuit : 1 mariage au total.</li>
        {PLAN_OFFERS.map((plan) => (
          <li key={plan.id}>
            {plan.label} : {plan.cents / 100} € par mois
            {BILLING_YEARLY_ENABLED ? ` ou ${plan.yearlyCents / 100} € par an` : ""}, {PLAN_SUMMARIES[plan.id].replace(/\.$/, "")}.
          </li>
        ))}
      </ul>
      <p>
        Tout nouveau compte prestataire bénéficie d&apos;un essai gratuit d&apos;un mois de l&apos;offre Pro. Aucun moyen de
        paiement n&apos;est demandé pour l&apos;essai, et aucun paiement n&apos;a lieu à son issue. À la fin de
        l&apos;essai, sans abonnement, le compte passe en accès limité pendant 30 jours : consultation des mariages et
        des documents, export des données, galeries déjà livrées toujours visibles par les couples. Aucun nouveau devis,
        facture, galerie ou dépôt. Des e-mails préviennent 7 jours et 1 jour avant la suppression. Ensuite, le compte
        prestataire et ses données, photos comprises, sont supprimés, sauf obligation légale. Les factures doivent être
        exportées : le prestataire les conserve 10 ans. Les comptes couple ne sont pas supprimés. Le second photographe
        invité sur un mariage est gratuit sur toutes les formules et n&apos;occupe pas une place d&apos;utilisateur interne.
      </p>
      <p>
        {testMode
          ? "Le paiement en ligne reste en mode test tant que l'ouverture des encaissements n'est pas annoncée. "
          : ""}
        Aucun tarif nouveau ne s&apos;applique sans information préalable.
      </p>

      <h2>4. Service fourni pendant la bêta</h2>
      <p>
        La bêta peut comporter des anomalies ou des interruptions. Conservez une copie des documents importants en dehors
        de l&apos;application. L&apos;éditeur met en œuvre des moyens raisonnables pour assurer la disponibilité et la
        sécurité du service.
      </p>
      <p>
        Dans les limites autorisées par la loi, l&apos;éditeur n&apos;est pas responsable des dommages indirects. Cette
        limitation ne s&apos;applique pas en cas de faute lourde ou dolosive, ni aux dommages corporels, ni aux autres cas
        où la loi l&apos;interdit.
      </p>

      <h2>5. Contenus, documents, galeries et messages</h2>
      <p>
        Vous restez seul responsable des contenus que vous déposez : photos, textes, messages, devis, contrats, factures,
        listes d&apos;invités, régimes alimentaires et informations sur des tiers. Vous garantissez disposer des droits et
        autorisations nécessaires, notamment le droit à l&apos;image.
      </p>
      <p>
        Les devis, contrats, factures et galeries sont produits pour le mariage concerné. Les messages privés restent
        entre le couple et le prestataire. L&apos;équipe du mariage voit le planning partagé, pas les budgets ni les
        devis.
      </p>
      <p>
        La galerie privée est réservée au couple et au photographe. Eux seuls peuvent verrouiller un moment ou une photo.
        L&apos;envoi de photos aux autres prestataires exige l&apos;accord des mariés, non précoché et retirable à tout
        moment. Le retrait de cet accord bloque à nouveau les envois.
      </p>
      <p>
        La validation d&apos;une sélection d&apos;album et le bon pour impression sont horodatés et conservés comme
        preuve. La signature d&apos;un devis s&apos;accompagne du formulaire de rétractation et des conditions générales
        de vente.
      </p>
      <p>
        Les régimes alimentaires et allergènes des invités sont des données de santé. Ils ne sont enregistrés
        qu&apos;avec le consentement explicite du couple, et servent uniquement à la restauration. Ils ne sont pas
        utilisés pour un autre usage.
      </p>

      <h2>6. Intelligence artificielle</h2>
      <p>
        L&apos;assistant est réservé aux prestataires. Il peut préparer une réponse ou un devis à partir d&apos;une
        demande et des formules du prestataire. Rien n&apos;est envoyé à un couple sans validation du prestataire. Les
        réponses portent la mention IA. Les données des clients ne servent pas à entraîner un modèle sans accord.
      </p>

      <h2>7. Comportements interdits</h2>
      <p>Il est interdit notamment :</p>
      <ul>
        <li>d&apos;utiliser le compte d&apos;un tiers ;</li>
        <li>de tenter de contourner les mesures de sécurité ou d&apos;accéder aux données d&apos;un autre mariage ;</li>
        <li>d&apos;envoyer du spam, d&apos;harceler ou d&apos;usurper une identité ;</li>
        <li>d&apos;introduire un virus ou tout code nuisible ;</li>
        <li>d&apos;extraire massivement des données au-delà d&apos;un usage normal du service.</li>
      </ul>

      <h2>8. Suspension et clôture</h2>
      <p>
        L&apos;éditeur peut suspendre ou clôturer un compte en cas de manquement à ces conditions ou de risque pour la
        sécurité. Vous pouvez demander la clôture de votre compte à tout moment depuis les réglages, ou en écrivant à{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. L&apos;export des données reste disponible 30 jours après la
        résiliation, puis les données sont supprimées, sauf obligation légale de conservation. Les durées sont indiquées
        dans la politique de confidentialité.
      </p>

      <h2>9. Propriété intellectuelle</h2>
      <p>
        L&apos;application, son nom, ses textes, son interface et ses éléments graphiques restent la propriété de
        l&apos;éditeur ou de leurs titulaires. Le service confère un droit d&apos;usage personnel, non exclusif et
        révocable.
      </p>
      <p>
        Les contenus que vous déposez restent les vôtres. Vous accordez à l&apos;éditeur une licence limitée pour les
        héberger, les afficher et les transmettre dans le seul but de fournir le service. Les photographies restent la
        propriété de leur auteur.
      </p>

      <h2>10. Données personnelles</h2>
      <p>
        Le traitement des données personnelles est décrit dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>. Export et suppression sont proposés dans les
        réglages, pour les mariés comme pour les prestataires.
      </p>
      <p>Durées de conservation :</p>
      <ul>
        <li>données du compte : pendant que le compte est actif. L&apos;export des données reste disponible 30 jours après la résiliation, puis les données sont supprimées ;</li>
        <li>factures et pièces comptables : 10 ans ;</li>
        <li>devis et contrats signés : 5 ans après la fin de la prestation ;</li>
        <li>messages : 3 ans après le mariage ;</li>
        <li>prospects : 3 ans après le dernier contact ;</li>
        <li>journaux techniques : 12 mois ;</li>
        <li>fiche Jour J conservée hors ligne sur l&apos;appareil : effacée 7 jours après le mariage.</li>
      </ul>

      <h2>11. Droit applicable</h2>
      <p>
        Ces conditions sont régies par le droit français. En cas de litige, une solution amiable sera recherchée en
        priorité en écrivant à <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. À défaut d&apos;accord, les tribunaux
        français compétents seront saisis, sous réserve des règles impératives de protection du consommateur.
      </p>
      <p>Si une clause est déclarée invalide, les autres restent en vigueur.</p>
      <p>
        Pour toute question : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalScreen>
  );
}
