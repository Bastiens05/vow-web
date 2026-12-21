import type { Metadata } from "next";
import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AccountMenu } from "@/components/layout/account-menu";

export const metadata: Metadata = {
  title: "Aperçu mariage prestataire",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

export default function TeslaVendorPreviewPage() {
  const model = weddingTeslaModel({
    weddingId: "demo",
    role: "vendor",
    dateLabel: "24 avril 2027",
    venue: "Château de la Louvière",
    quoteDetail: "Devis envoyé",
    documentDetail: "2 pièces",
  });
  return (
    <div>
      <header data-vow-appbar="" className="sticky top-0 z-40 border-b border-line bg-ivory px-4 py-3 text-ink">
        <div className="mx-auto flex max-w-[720px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold">Studio Lumière</p>
            <p className="truncate text-[12px] text-muted">Photographe</p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="inline-flex h-10 w-10 items-center justify-center" aria-hidden>✉</span>
            <span className="hidden md:inline-flex"><ThemeToggle /></span>
            <AccountMenu />
          </div>
        </div>
      </header>
      <TeslaWeddingHome actions={model.actions} rows={model.rows} />
    </div>
  );
}
