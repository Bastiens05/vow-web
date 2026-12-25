import type { Metadata } from "next";
import { AccountMenu } from "@/components/layout/account-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { TeslaEmpty, TeslaProgress, TeslaTabs } from "@/components/tesla/tesla-ui";
import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";

export const metadata: Metadata = {
  title: "Aperçu Lot 4",
  description: "Démonstration visuelle. Aucune donnée n'est enregistrée.",
};

const WEDDINGS = [
  { id: "demo", title: "Léa & Hugo", date: "2027-04-24", isDemo: true },
  { id: "demo-2", title: "Inès & Marc", date: "2027-06-19", isDemo: true },
];

export default async function Lot4PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; onglet?: string }>;
}) {
  const query = await searchParams;
  const vue = query.vue ?? "prestataire";
  const onglet = query.onglet ?? "";
  if (vue === "couple") {
    const model = weddingTeslaModel({
      weddingId: "demo",
      role: "couple",
      dateLabel: "24 avril 2027",
      venue: "Château de la Louvière",
      quoteDetail: "1 devis à valider",
      documentDetail: "Contrats et pièces",
    });
    return (
      <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">
        <PreviewBar title="Léa & Hugo" role="couple" />
        <TeslaWeddingHome actions={model.actions} rows={model.rows} />
      </div>
    );
  }
  if (vue === "devis") {
    const tab = onglet === "factures" || onglet === "avoirs" ? onglet : "devis";
    return (
      <Subpage title="Devis & factures" subtitle="Léa & Hugo">
        <TeslaTabs
          active={tab}
          tabs={[
            { id: "devis", label: "Devis", href: "/apercu/lot-4?vue=devis" },
            { id: "factures", label: "Factures", href: "/apercu/lot-4?vue=devis&onglet=factures" },
            { id: "avoirs", label: "Avoirs", href: "/apercu/lot-4?vue=devis&onglet=avoirs" },
          ]}
        />
        {tab === "devis" ? (
          <>
            <TeslaProgress label="Suivi du devis" detail="Envoyé" value={40} />
            <div className="mt-4 border-b border-line py-4">
              <p className="text-[17px] font-medium">D-2027-001</p>
              <p className="mt-1 text-[13px] text-muted">2 400 € · Envoyé</p>
            </div>
          </>
        ) : null}
        {tab === "factures" ? (
          <div className="mt-4 border-b border-line py-4">
            <p className="text-[17px] font-medium">FA-2027-001</p>
            <p className="mt-1 text-[13px] text-muted">2 400 € · Émise</p>
          </div>
        ) : null}
        {tab === "avoirs" ? <TeslaEmpty title="Aucun avoir">Les avoirs de ce mariage apparaîtront ici.</TeslaEmpty> : null}
      </Subpage>
    );
  }
  if (vue === "documents") {
    const tab = onglet === "coffre" ? "coffre" : "pieces";
    return (
      <Subpage title="Documents" subtitle="Léa & Hugo">
        <TeslaTabs
          active={tab}
          tabs={[
            { id: "pieces", label: "Pièces", href: "/apercu/lot-4?vue=documents" },
            { id: "coffre", label: "Coffre", href: "/apercu/lot-4?vue=documents&onglet=coffre" },
          ]}
        />
        {tab === "pieces" ? <TeslaEmpty title="Aucune pièce">Les documents du mariage apparaîtront ici.</TeslaEmpty> : null}
        {tab === "coffre" ? <TeslaEmpty title="Coffre vide">Les pièces du coffre apparaîtront ici.</TeslaEmpty> : null}
      </Subpage>
    );
  }
  if (vue === "mariages") {
    return (
      <Subpage title="Tous les mariages">
        <div className="grid gap-4 px-4 pb-24 pt-4 lg:grid-cols-2 xl:grid-cols-3">
          {WEDDINGS.map((wedding) => (
            <article key={wedding.id} className="overflow-hidden rounded-2xl bg-paper">
              <img src="/images/fond-chateau-mariage.webp" alt="" className="h-40 w-full object-cover" />
              <div className="px-4 py-4">
                <p className="text-[13px] text-muted">{wedding.date === "2027-04-24" ? "24 avril 2027" : "19 juin 2027"}</p>
                <h2 className="mt-1 text-[22px] font-medium tracking-[-0.01em]">{wedding.title}</h2>
              </div>
            </article>
          ))}
        </div>
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-[var(--vow-bg)] px-4 py-3">
          <span className="flex min-h-12 items-center justify-center rounded-xl bg-paper text-[16px] font-medium">+ Nouveau mariage</span>
        </div>
      </Subpage>
    );
  }
  const model = weddingTeslaModel({
    weddingId: "demo",
    role: "vendor",
    dateLabel: "24 avril 2027",
    venue: "Château de la Louvière",
    quoteDetail: "Devis envoyé",
    documentDetail: "2 pièces",
  });
  return (
    <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-[var(--vow-bg)] px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-3">
          <div className="min-w-0 flex-1">
            <WeddingSwitcher currentId="demo" weddings={WEDDINGS} />
            <p className="text-[12px] text-muted">24 avril 2027</p>
          </div>
          <ThemeToggle />
          <AccountMenu role="vendor" name="Studio Lumière" email="studio@example.com" />
        </div>
      </header>
      <TeslaWeddingHome actions={model.actions} rows={model.rows} title="Léa & Hugo" dateLabel="24 avril 2027" countdown="J-124" />
    </div>
  );
}

function PreviewBar({ title, role }: { title: string; role: "vendor" | "couple" }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[var(--vow-bg)] px-4 pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-base font-medium">{title}</p>
        <ThemeToggle />
        <AccountMenu role={role} name={role === "couple" ? "Léa Martin" : "Studio Lumière"} email={role === "couple" ? "lea@example.com" : "studio@example.com"} weddingHref="/apercu/lot-4?vue=couple" />
      </div>
    </header>
  );
}

function Subpage({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-[var(--vow-bg)] px-3 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2">
          <span className="text-2xl leading-none">‹</span>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-[17px] font-medium tracking-[-0.01em]">{title}</p>
            {subtitle ? <p className="text-[12px] text-muted">{subtitle}</p> : null}
          </div>
          <ThemeToggle />
          <AccountMenu role="vendor" name="Studio Lumière" email="studio@example.com" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-4">{children}</main>
    </div>
  );
}
