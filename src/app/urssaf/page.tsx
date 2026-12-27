import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActivityComplete } from "@/components/studio/activity-complete";
import { StudioShell } from "@/components/studio/studio-shell";
import { UrssafBoard } from "@/components/studio/urssaf-board";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "URSSAF" };

export default async function UrssafPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const profile = session.vendor ? await loadActivityProfile(session.vendor.id) : null;
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="URSSAF"
      description="Calcul des cotisations et préparation de la déclaration de revenus. Le taux se choisit selon la nature de l'activité."
    >
      {profile ? null : (
        <div className="mb-4">
          <ActivityComplete />
        </div>
      )}
      <UrssafBoard profile={profile} />
    </StudioShell>
  );
}
