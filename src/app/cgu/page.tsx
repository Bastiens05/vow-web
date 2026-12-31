import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Conditions générales d'utilisation" };

export default function TermsPage() {
  return (
    <LegalScreen title="Conditions générales d'utilisation">
      <p>Dernière mise à jour : 31 décembre 2026. Texte de bêta, à faire valider avant l&apos;ouverture au public.</p>
      <h2>1. Éditeur</h2>
      <p>
        Ringlink est édité par Bastien Sellier, photographe de mariage. SIRET : À compléter. Adresse : À compléter.
        Contact : À compléter.
      </p>
      <h2>2. Objet</h2>
      <p>
        Ringlink est l&apos;espace partagé entre un prestataire de mariage et ses couples. L&apos;application est gratuite
        pour les couples. Le prestataire peut souscrire une offre payante.
      </p>
      <h2>3. Compte</h2>
      <p>
        L&apos;accès repose sur un compte personnel. L&apos;utilisateur fournit des informations exactes et protège ses
        identifiants. Un couple rejoint un mariage par invitation liée à son e-mail.
      </p>
      <h2>4. Rôle de Ringlink</h2>
      <p>
        Chaque prestataire reste responsable des données de ses clients. Ringlink héberge le service et agit comme
        sous-traitant pour ces données, selon la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>. Ringlink reste responsable de la sécurité du
        service et de la modération.
      </p>
      <h2>5. Documents, galeries et messages</h2>
      <p>
        Les devis, contrats, factures et galeries sont produits pour le mariage concerné. Les messages privés restent
        entre le couple et le prestataire. L&apos;équipe du mariage voit le planning partagé, pas les budgets ni les
        devis. L&apos;envoi de photos aux autres prestataires exige l&apos;accord des mariés, non précoché et retirable à
        tout moment.
      </p>
      <h2>6. Intelligence artificielle</h2>
      <p>
        L&apos;assistant est réservé aux prestataires. Il n&apos;envoie rien à un couple sans validation. Les réponses
        portent la mention IA. Les données des clients ne servent pas à entraîner un modèle sans accord.
      </p>
      <h2>7. Données personnelles</h2>
      <p>
        Export et suppression sont proposés dans les réglages. Les factures sont conservées 10 ans. Les autres durées
        sont indiquées dans la politique de confidentialité.
      </p>
      <h2>8. Responsabilité</h2>
      <p>
        Ringlink fournit un outil d&apos;organisation. Le prestataire reste responsable de ses prestations, de ses
        documents commerciaux et des autorisations d&apos;image.
      </p>
      <h2>9. Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit français. Médiateur de la consommation : À compléter.</p>
    </LegalScreen>
  );
}
