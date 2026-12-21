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
            <p className="truncate text-base font-semibold">Léa & Hugo</p>
            <p className="truncate text-[12px] text-muted">24 avril 2027 · Château</p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="inline-flex h-10 w-10 items-center justify-center" aria-hidden>✉</span>
            <span className="hidden md:inline-flex"><ThemeToggle /></span>
            <AccountMenu />
          </div>
        </div>
      </header>
      <TeslaWeddingHome actions={model.actions} rows={model.rows} />
      <nav
        aria-label="Espace mariés"
        data-vow-tabbar=""
        className="fixed inset-x-0 bottom-0 z-[70] flex border-t border-line bg-ivory px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-ink md:hidden"
      >
        {["Accueil", "Messages", "Documents", "Réglages"].map((label) => (
          <span key={label} className="flex min-h-12 flex-1 items-center justify-center text-xs">{label}</span>
        ))}
      </nav>
    </div>
  );
}
