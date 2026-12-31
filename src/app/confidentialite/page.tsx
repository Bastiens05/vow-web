import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function PrivacyPage() {
  return (
    <LegalScreen title="Politique de confidentialité">
      <p>Dernière mise à jour : 31 décembre 2026. Texte de bêta, à faire valider avant l&apos;ouverture au public.</p>
      <h2>Responsable</h2>
      <p>
        Pour le compte et le service Ringlink : Bastien Sellier, éditeur. SIRET : À compléter. Contact RGPD : À
        compléter. Pour les données d&apos;un mariage, le prestataire est en principe responsable de traitement et
        Ringlink agit comme sous-traitant.
      </p>
      <h2>Données traitées</h2>
      <p>
        Identité et e-mail du compte, informations du mariage, messages, documents, galeries, paiements liés à
        l&apos;abonnement ou aux acomptes, journaux techniques. Les consentements marketing ne sont jamais précochés.
      </p>
      <h2>Finalités</h2>
      <p>
        Fournir l&apos;espace prestataire et l&apos;espace mariés, livrer les galeries, établir les documents, assurer la
        sécurité, répondre aux demandes d&apos;accès, d&apos;export et de suppression.
      </p>
      <h2>Durées</h2>
      <p>
        Factures et pièces comptables : 10 ans. Devis, contrats et messages : proposition de 5 ans après le mariage, à
        valider. Galeries : proposition de 12 mois, avec rappel 30 jours avant. Journal de l&apos;agent : 12 mois.
        Prospects : 3 ans après le dernier contact émanant du prospect.
      </p>
      <h2>Sous-traitants</h2>
      <ul>
        <li>Vercel Inc. — hébergement de l&apos;application. Établissement : États-Unis, fonctions épinglées à Paris.</li>
        <li>Supabase — base de données et authentification. Région : Paris (eu-west-3).</li>
        <li>Resend — e-mails produit, uniquement si une clé est configurée. Établissement : À compléter.</li>
        <li>Stripe — paiements en mode test tant que la production n&apos;est pas ouverte. Établissement : À compléter.</li>
        <li>
          Vercel AI Gateway et Google — assistant prestataire, avec non-conservation demandée. Un transfert hors Union
          européenne reste possible : À compléter avant d&apos;annoncer un traitement exclusivement européen.
        </li>
      </ul>
      <h2>Droits</h2>
      <p>
        Accès, rectification, effacement, opposition, portabilité et limitation. Les mariés et les prestataires
        disposent de l&apos;export et de la demande de suppression dans leurs réglages. Réclamation possible auprès de la
        CNIL.
      </p>
      <h2>Cookies</h2>
      <p>
        Les cookies nécessaires à la connexion sont utilisés. Aucun traceur publicitaire n&apos;est déposé. La mesure
        d&apos;audience, si elle est activée, demandera un consentement. Voir aussi les{" "}
        <Link href="/mentions-legales">mentions légales</Link>.
      </p>
    </LegalScreen>
  );
}
