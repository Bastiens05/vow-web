import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ComptaBoard } from "@/components/studio/compta-board";
import { StudioShell } from "@/components/studio/studio-shell";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptabilité" };

export default async function ComptabilitePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="Comptabilité"
      description="Ce qui est prêt, ce qui manque, et le rapprochement des mouvements avec leurs justificatifs."
    >
      <ComptaBoard />
    </StudioShell>
  );
}
