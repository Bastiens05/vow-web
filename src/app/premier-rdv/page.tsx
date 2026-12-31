import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Premier rendez-vous" };

export default async function FirstMeetingPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <div className="mk-page">
      <MkBack href="/dossiers" label="Dossiers" />
      <h1>Premier rendez-vous</h1>
      <p className="mk-muted">Appel, visio ou rencontre. Les réponses nourrissent le devis, sans envoi automatique.</p>
      <p className="mk-line">Date et lieu</p>
      <p className="mk-line">Formule envisagée</p>
      <p className="mk-line">Questions encore ouvertes</p>
      <p>
        <Link href="/reglages#formules">Mes formules</Link>
      </p>
      <MkLegal>Les informations du rendez-vous servent à préparer l&apos;offre. Aucun message commercial sans accord.</MkLegal>
    </div>
  );
}
