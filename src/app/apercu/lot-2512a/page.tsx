import type { Metadata } from "next";
import { AccountMenu } from "@/components/layout/account-menu";
import { CopilotPanel } from "@/components/copilot/copilot-panel";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { CoupleVaultBoard } from "@/components/wedding/couple-vault-board";
import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";

export const metadata: Metadata = {
  title: "Aperçu coffre et copilote",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

export default async function Lot2512PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; formule?: string }>;
}) {
  const query = await searchParams;
  const couple = query.vue === "couple" || query.vue === "coffre";
  const coffre = query.vue === "coffre";
  const gratuit = query.formule === "gratuit";
  const model = weddingTeslaModel({
    weddingId: "demo",
    role: couple ? "couple" : "vendor",
    dateLabel: "24 avril 2027",
    venue: "Château de la Louvière",
    quoteDetail: couple ? "1 devis à valider" : "Devis envoyé",
    documentDetail: couple ? "Contrats et pièces" : "2 pièces",
  });
  return (
    <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-[var(--vow-bg)] px-4 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-2">
          {coffre ? (
            <>
              <span className="text-2xl leading-none">‹</span>
              <div className="min-w-0 flex-1 text-center">
                <p className="text-[17px] font-medium tracking-[-0.01em]">Coffre-fort</p>
                <p className="text-[12px] text-muted">Léa & Hugo</p>
              </div>
            </>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium tracking-[-0.01em]">Léa & Hugo</p>
              <p className="truncate text-[12px] text-muted">24 avril 2027</p>
            </div>
          )}
          {couple ? null : <CopilotPanel allowed={!gratuit} weddingId="demo" vendorUserId="demo" preview />}
          <ThemeToggle />
          <AccountMenu
            role={couple ? "couple" : "vendor"}
            name={couple ? "Léa Martin" : "Studio Lumière"}
            email={couple ? "lea@example.com" : "studio@example.com"}
            weddingHref="/apercu/lot-2512a?vue=couple"
            vaultHref="/apercu/lot-2512a?vue=couple"
          />
        </div>
      </header>
      {coffre ? (
        <main className="mx-auto w-full max-w-3xl px-5 py-6">
          <CoupleVaultBoard
            weddingId="demo"
            userId="demo"
            preview
            stored={[
              { id: "1", kind: "identity", label: "Pièces d'identité", file_name: "cni-lea.pdf" },
              { id: "2", kind: "contract", label: "Contrats signés", file_name: "contrat-photo.pdf" },
              { id: "3", kind: "rib", label: "RIB", file_name: "rib-ancien.pdf" },
            ]}
          />
        </main>
      ) : (
        <TeslaWeddingHome actions={model.actions} rows={model.rows} title="Léa & Hugo" dateLabel="24 avril 2027" countdown="J-124" />
      )}
    </div>
  );
}
