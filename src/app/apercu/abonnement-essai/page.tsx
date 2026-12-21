import type { Metadata } from "next";
import { PlanPicker } from "@/app/abonnement/offer";

export const metadata: Metadata = {
  title: "Aperçu abonnement essai",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

export default function TrialSubscriptionPreviewPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 text-ink">
      <p className="text-sm text-muted">Prestataires</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Les formules.</h1>
      <p className="mt-3 text-lg font-semibold">Votre formule : Essai Pro</p>
      <p className="mt-2 text-sm text-muted">14 jours restants. Elle bascule automatiquement en Gratuit après l&apos;essai, sans carte requise.</p>
      <div className="mt-8">
        <PlanPicker current="essentiel" comped={false} trial />
      </div>
    </div>
  );
}
