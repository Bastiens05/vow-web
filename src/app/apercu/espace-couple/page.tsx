import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ChromePreview } from "@/components/theme/chrome-preview";

export const metadata: Metadata = {
  title: "Aperçu espace couple",
  description: "Démonstration visuelle de l'espace couple. Aucune donnée n'est enregistrée.",
};

export default function CoupleNightPreviewPage() {
  return (
    <>
    <ChromePreview studio="Léa & Hugo" section="Devis et factures" />
    <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-8 pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-accent">Espace mariés</p>
          <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Léa & Hugo</h1>
          <p className="mt-3 text-base leading-7 text-muted">24 avril 2027 · Château de la Louvière</p>
        </div>
        <ThemeToggle />
      </header>

      <Card className="space-y-3">
        <p className="text-xs text-muted">D-2026-001</p>
        <h2 className="text-2xl">Reportage photo</h2>
        <p>3 000,00 € · Envoyé</p>
        <Button type="button">Accepter le devis</Button>
      </Card>

      <Card className="space-y-2">
        <p className="text-xs text-muted">FA-2026-0001</p>
        <h2 className="text-xl font-semibold">Facture</h2>
        <p>3 000,00 € · Émise</p>
        <p className="text-sm">Reste à payer 2 100,00 €</p>
        <Button type="button" variant="secondary">PDF</Button>
      </Card>

      <Card className="space-y-2">
        <p className="text-xs text-muted">AV-2026-0001</p>
        <h2 className="text-xl font-semibold">Avoir</h2>
        <p>-3 000,00 € · Émis</p>
      </Card>

      <div>
        <PageHeader eyebrow="Espace mariés" title="Documents" description="Contrats, devis et pièces partagées." />
        <Card className="grid gap-3">
          <Field label="Rechercher">
            <TextInput name="q" placeholder="Contrat, devis…" />
          </Field>
          <Button type="button" variant="secondary">Ouvrir le coffre</Button>
        </Card>
      </div>

      <nav
        aria-label="Espace mariés"
        data-vow-tabbar=""
        className="fixed inset-x-0 bottom-0 z-[70] flex overflow-x-auto border-t border-line bg-ivory px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-muted md:hidden"
      >
        {["Accueil", "Messages", "Documents", "Réglages"].map((label) => (
          <span key={label} className="flex min-h-12 flex-1 items-center justify-center text-xs">
            {label}
          </span>
        ))}
      </nav>
    </div>
    </>
  );
}
