import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <LegalScreen title="Mentions légales">
      <p>Dernière mise à jour : 1er janvier 2027. Textes de bêta issus de la version validée le 6 décembre 2026.</p>
      <h2>Éditeur</h2>
      <p>
        Bastien Sellier
        <br />
        Personne physique
        <br />
        Directeur de la publication : Bastien Sellier
        <br />
        Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
      </p>
      <p>
        Pendant la bêta, aucune adresse postale ni aucun numéro de téléphone n&apos;est publié. Conformément à
        l&apos;article 6-III-2 de la LCEN, l&apos;éditeur a choisi de préserver son anonymat ; ses coordonnées ont été
        communiquées à l&apos;hébergeur.
      </p>
      <h2>Hébergeur</h2>
      <p>
        Vercel Inc.
        <br />
        Site : <a href="https://vercel.com">https://vercel.com</a>
      </p>
      <h2>Données</h2>
      <p>
        La base est hébergée par Supabase, région Paris. Les sous-traitants sont Vercel, Supabase, Resend, Stripe et le
        fournisseur d&apos;intelligence artificielle. Le détail et les garanties de transfert figurent dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
      <h2>Paiement</h2>
      <p>
        Le paiement de l&apos;abonnement, lorsqu&apos;il est ouvert, est traité par Stripe. Ringlink n&apos;encaisse pas
        les prestations convenues entre le prestataire et les mariés. Le paiement reste en mode test tant que
        l&apos;ouverture n&apos;est pas annoncée.
      </p>
      <h2>Propriété</h2>
      <p>
        Les photographies restent la propriété de leur auteur. Ringlink n&apos;acquiert aucun droit sur les images des
        mariages.
      </p>
      <h2>Droit applicable</h2>
      <p>
        Le service est soumis au droit français. À défaut d&apos;accord amiable, les tribunaux compétents sont déterminés
        selon les règles légales. Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalScreen>
  );
}
