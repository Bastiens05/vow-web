import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActivityComplete } from "@/components/studio/activity-complete";
import { ComptaBoard } from "@/components/studio/compta-board";
import { StudioShell } from "@/components/studio/studio-shell";
import { UrssafBoard } from "@/components/studio/urssaf-board";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptabilité" };

export default async function ComptabilitePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const profile = session.vendor ? await loadActivityProfile(session.vendor.id) : null;
  return (
    <StudioShell
      eyebrow={vendorSpaceTitle(session.vendor?.category ?? null)}
      title="Comptabilité"
      description="Pièces, rapprochement, cotisations URSSAF et préparation de la déclaration. Rien n'est transmis."
    >
      {profile ? null : (
        <div className="mb-4">
          <ActivityComplete />
        </div>
      )}
      <ComptaBoard profile={profile} />
      <section id="urssaf" className="mt-8 grid gap-4">
        <div>
          <p className="text-sm text-muted">Cotisations</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight">URSSAF</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Le taux suit la nature de l&apos;activité : 12,3 %, 21,2 % ou 25,6 %. Le chiffre encaissé se prépare chaque mois ou chaque trimestre. La déclaration reste une préparation, sans transmission.
          </p>
        </div>
        <UrssafBoard profile={profile} />
      </section>
    </StudioShell>
  );
}
