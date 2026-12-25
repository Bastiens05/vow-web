import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Aperçu pages sans photo",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

export default async function Lot3bPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = (await searchParams).page ?? "mariages";
  const title =
    page === "devis" ? "Devis et factures" : page === "documents" ? "Documents" : page === "abonnement" ? "Les formules." : "Vos mariages";
  return (
    <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">
      <header data-vow-appbar="" className="fixed inset-x-0 top-0 z-40 border-b border-line bg-ivory px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center">
          <div>
            <p className="text-base font-medium tracking-[-0.01em]">‹ Léa & Hugo</p>
            <p className="text-[12px] text-muted">19 juin 2027</p>
          </div>
        </div>
      </header>
      <main className="px-5 pt-[calc(3.5rem+env(safe-area-inset-top,0px)+1.25rem)] md:pt-[calc(3.5rem+2rem)]">
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        {page === "devis" ? (
          <div className="mt-6 rounded-3xl border border-line bg-paper p-5 text-ink">
            <h2 className="text-3xl font-semibold tracking-tight">Factures et avoirs</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Numérotation continue FA- puis AV-.</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Le titre reste entièrement visible sous l&apos;en-tête.</p>
        )}
      </main>
    </div>
  );
}
