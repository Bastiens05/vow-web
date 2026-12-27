import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/studio-shell";
import { ValidationList } from "@/components/studio/validation-list";
import { Card } from "@/components/ui/card";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Marketing" };

const ITEMS = [
  { id: "post", title: "Publication préparée", detail: "Un texte et une sélection de photos attendent votre validation. Rien n'est publié." },
  { id: "story", title: "Story du mariage", detail: "Le brouillon reste ici tant que les droits à l'image ne sont pas vérifiés." },
];

export default async function MarketingPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  return (
    <StudioShell
      eyebrow="Espace prestataire"
      title="Marketing"
      description="Contenus pour les réseaux, préparés puis validés par vous."
    >
      <Card className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight">Droit à l&apos;image</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          L&apos;accord des mariés ne couvre pas les invités reconnaissables. Un enfant demande l&apos;accord écrit de ses parents. Ces points restent à vérifier avant toute publication.
        </p>
      </Card>
      <ValidationList items={ITEMS} actionLabel="Valider le brouillon" />
    </StudioShell>
  );
}
