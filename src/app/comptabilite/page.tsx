import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActivityComplete } from "@/components/studio/activity-complete";
import { ComptaBoard } from "@/components/studio/compta-board";
import { StudioShell } from "@/components/studio/studio-shell";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptabilité" };

export default async function ComptabilitePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const profile = session.vendor ? await loadActivityProfile(session.vendor.id) : null;
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="Comptabilité"
      description="Ce qui est prêt, ce qui manque, et le rapprochement des mouvements avec leurs justificatifs."
    >
      {profile ? null : (
        <div className="mb-4">
          <ActivityComplete />
        </div>
      )}
      <ComptaBoard profile={profile} />
    </StudioShell>
  );
}
