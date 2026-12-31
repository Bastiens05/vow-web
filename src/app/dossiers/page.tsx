import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { Card } from "@/components/ui/card";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Dossiers" };

const LINKS = [
  { href: "/messages", label: "Mails et messages", detail: "Conversations avec les couples" },
  { href: "/coffre-fort", label: "Contrats et pièces", detail: "Coffre-fort de l'activité" },
  { href: "/mariages", label: "Devis", detail: "Devis de chaque mariage" },
  { href: "/tresorerie", label: "Factures et paiements", detail: "Factures, acomptes, encaissements" },
];

export default async function DossiersPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow={vendorSpaceTitle(session.vendor?.category ?? null)}
      title="Dossiers"
      description="Mails, contrats, devis et factures au même endroit. L'agent prépare, vous validez avant tout envoi."
    >
      <div className="grid gap-3">
        {LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="block">
            <Card>
              <h2 className="text-xl font-semibold tracking-tight">{item.label}</h2>
              <p className="mt-2 text-sm text-muted">{item.detail}</p>
            </Card>
          </Link>
        ))}
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">À préparer, puis à valider</h2>
          <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
            <li>Le devis n&apos;est pas obligatoire pour un photographe. L&apos;information précontractuelle l&apos;est.</li>
            <li>Les CGV sont à fournir à un particulier avant le contrat.</li>
            <li>La rétractation de 14 jours s&apos;applique en principe à un contrat signé à distance par un particulier.</li>
            <li>Les mentions obligatoires de la facture restent à vérifier avant tout envoi.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-xl font-semibold tracking-tight">Facturation électronique</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            La réception des factures électroniques est indiquée depuis le 1er septembre 2026. L&apos;émission par les micro-entreprises et les PME est indiquée au plus tard le 1er septembre 2027. Aucune plateforme n&apos;est branchée ici. Ces dates restent à vérifier avant tout usage réel.
          </p>
        </Card>
      </div>
    </StudioShell>
  );
}
