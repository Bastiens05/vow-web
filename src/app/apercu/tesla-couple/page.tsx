import type { Metadata } from "next";
import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AccountMenu } from "@/components/layout/account-menu";

export const metadata: Metadata = {
  title: "Aperçu mariage couple",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

export default function TeslaCouplePreviewPage() {
  const model = weddingTeslaModel({
    weddingId: "demo",
    role: "couple",
    dateLabel: "24 avril 2027",
    venue: "Château de la Louvière",
    quoteDetail: "1 devis à valider",
    documentDetail: "Contrats et pièces",
  });
  return (
    <div>
      <header data-vow-appbar="" className="sticky top-0 z-40 border-b border-line bg-ivory px-4 py-3 text-ink">
        <div className="mx-auto flex max-w-[720px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-medium tracking-[-0.01em]">Léa & Hugo</p>
            <p className="truncate text-[12px] text-muted">24 avril 2027 · Château</p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="inline-flex h-10 w-10 items-center justify-center" aria-label="Messages">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 17.5 4.5 20V7.5A2.5 2.5 0 0 1 7 5h10a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 17 16H8.2L6 17.5Z" /></svg>
            </span>
            <ThemeToggle />
            <AccountMenu role="couple" name="Léa Martin" email="lea@example.com" weddingHref="/apercu/tesla-couple" />
          </div>
        </div>
      </header>
      <TeslaWeddingHome actions={model.actions} rows={model.rows} title="Léa & Hugo" dateLabel="24 avril 2027" countdown="J-124" />
    </div>
  );
}
