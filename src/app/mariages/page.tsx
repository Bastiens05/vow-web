import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { WeddingDirectory } from "@/components/wedding/wedding-directory";
import { loadPlaceLines } from "@/server/home-counts";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Mariages" };

export default async function WeddingsPage() {
  const session = await requireSession();
  const weddings = await listMyWeddings(session.userId);
  const places = await loadPlaceLines(weddings);
  const vendor = session.profile.role === "vendor";
  const real = weddings.filter((wedding) => !wedding.is_demo);
  const inviteWedding = real.find((wedding) => wedding.memberRole === "vendor" && !wedding.coupleJoined);
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <PageHeader
        eyebrow={vendor ? "Espace prestataire" : "Espace mariés"}
        title="Mariages"
        description={vendor ? "Tous vos mariages, les plus proches d'abord. La démo reste à part." : "Votre mariage."}
        actions={
          vendor && real.length > 0 ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              {inviteWedding ? (
                <ButtonLink href={`/mariage/${inviteWedding.id}/inviter`}>
                  Inviter le couple
                </ButtonLink>
              ) : null}
              <ButtonLink href="/espace/mariages/nouveau" variant="secondary">Nouveau mariage</ButtonLink>
            </div>
          ) : null
        }
      />
      {real.length === 0 ? (
        <div className="mb-8">
          <EmptyState title="Aucun mariage pour l'instant">
            {vendor ? <ButtonLink href="/espace/mariages/nouveau">Créez votre premier mariage</ButtonLink> : <p>Une invitation vous ouvrira l&apos;espace.</p>}
          </EmptyState>
        </div>
      ) : null}
      <WeddingDirectory weddings={weddings} places={places} />
    </div>
  );
}
