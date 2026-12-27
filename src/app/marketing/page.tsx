import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { ValidationList } from "@/components/studio/validation-list";
import { Card } from "@/components/ui/card";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Marketing" };

const ITEMS = [
  {
    id: "post",
    title: "Publication préparée",
    detail: "L'agent a préparé un texte et une sélection de photos. Rien n'est publié.",
  },
  {
    id: "story",
    title: "Story du mariage",
    detail: "Le brouillon reste ici tant que les droits à l'image ne sont pas vérifiés.",
  },
];

export default async function MarketingPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow={vendorSpaceTitle(session.vendor?.category ?? null)}
      title="Marketing"
      description="Contenus pour les réseaux, préparés par l'agent puis validés par vous."
    >
      <Card className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight">Droit à l&apos;image</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
          <li>L&apos;accord des mariés ne couvre pas les invités reconnaissables.</li>
          <li>Un enfant demande l&apos;accord écrit de ses parents.</li>
          <li>Le RGPD s&apos;applique dès qu&apos;une personne peut être reconnue.</li>
          <li>Ces points restent à vérifier avant toute publication.</li>
        </ul>
      </Card>
      <ValidationList items={ITEMS} actionLabel="Valider le brouillon" />
    </StudioShell>
  );
}
