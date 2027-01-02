import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import {
  LEGAL_MEDIATOR_EMAIL,
  LEGAL_MEDIATOR_NAME,
  LEGAL_MEDIATOR_SIGNED_ON,
  LEGAL_MEDIATOR_URL,
  legalMediatorConfirmed,
  legalPublishedAt,
  legalRegistrationLine,
} from "@/lib/legal-config";
import { legalAddressLine } from "@/server/legal-address";
import { stripeTestMode } from "@/server/stripe";

export const metadata: Metadata = { title: "Mentions légales" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function LegalNoticePage() {
  await connection();
  const testMode = stripeTestMode();
  return (
    <LegalScreen title="Mentions légales">
      <p>Dernière mise à jour : {legalPublishedAt()}.</p>
      <h2>Éditeur</h2>
      <p>
        Bastien Sellier EI
        <br />
        {legalRegistrationLine()}
        <br />
        {legalAddressLine()}
        <br />
        Directeur de la publication : Bastien Sellier
        <br />
        Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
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
        les prestations convenues entre le prestataire et les mariés.
        {testMode ? " Le paiement reste en mode test tant que l'ouverture n'est pas annoncée." : ""}
      </p>
      <h2>Propriété</h2>
      <p>
        Les photographies restent la propriété de leur auteur. Ringlink n&apos;acquiert aucun droit sur les images des
        mariages.
      </p>
      {legalMediatorConfirmed() ? (
        <>
          <h2>Médiateur</h2>
          <p>
            {LEGAL_MEDIATOR_NAME}
            <br />
            Convention signée le {LEGAL_MEDIATOR_SIGNED_ON}
            <br />
            Saisine : <a href={`mailto:${LEGAL_MEDIATOR_EMAIL}`}>{LEGAL_MEDIATOR_EMAIL}</a>
            <br />
            <a href={LEGAL_MEDIATOR_URL}>{LEGAL_MEDIATOR_URL}</a>
          </p>
        </>
      ) : null}
      <h2>Droit applicable</h2>
      <p>
        Le service est soumis au droit français. À défaut d&apos;accord amiable, les tribunaux compétents sont déterminés
        selon les règles légales. Contact : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalScreen>
  );
}
