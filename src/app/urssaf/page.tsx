import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { UrssafBoard } from "@/components/studio/urssaf-board";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "URSSAF" };

export default async function UrssafPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="URSSAF"
      description="Calcul des cotisations et préparation de la déclaration de revenus. Le taux se choisit selon la nature de l'activité."
    >
      <UrssafBoard />
    </StudioShell>
  );
}
