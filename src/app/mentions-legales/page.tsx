import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <LegalScreen title="Mentions légales">
      <p>Dernière mise à jour : 31 décembre 2026.</p>
      <h2>Éditeur</h2>
      <p>
        Bastien Sellier
        <br />
        Photographe de mariage
        <br />
        Statut : À compléter
        <br />
        SIRET : À compléter
        <br />
        Adresse : À compléter
        <br />
        E-mail : À compléter
        <br />
        Téléphone : À compléter
        <br />
        Directeur de la publication : Bastien Sellier
      </p>
      <h2>Hébergeur</h2>
      <p>
        Vercel Inc.
        <br />
        440 N Barranca Ave #4133
        <br />
        Covina, CA 91723
        <br />
        États-Unis
        <br />
        https://vercel.com
      </p>
      <h2>Données</h2>
      <p>
        La base est hébergée par Supabase, région Paris. Le détail des sous-traitants figure dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
      <h2>Propriété</h2>
      <p>
        Les photographies restent la propriété de leur auteur. Ringlink n&apos;acquiert aucun droit sur les images des
        mariages.
      </p>
    </LegalScreen>
  );
}
