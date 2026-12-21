import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ChromePreview } from "@/components/theme/chrome-preview";
import { currentFormulaLabel, trialFormulaNote } from "@/lib/domain/plans";

export const metadata: Metadata = {
  title: "Aperçu espace prestataire",
  description: "Démonstration visuelle de l'espace prestataire. Aucune donnée n'est enregistrée.",
};

export default function VendorNightPreviewPage() {
  return (
    <>
    <ChromePreview studio="Studio démo" section="Devis et factures" />
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))]">
      <header className="mb-7 flex max-w-2xl items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-accent">Espace prestataire</p>
          <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Vos mariages</h1>
          <p className="mt-3 text-base leading-7 text-ink">Studio démo · Photographe</p>
          <p className="mt-2 text-sm text-ink">Votre formule : {currentFormulaLabel({ plan: "essentiel", trial: true })}</p>
          <p className="mt-1 text-sm text-muted">{trialFormulaNote(14)}</p>
        </div>
        <ThemeToggle />
      </header>
      <div className="mb-6">
        <ButtonLink href="/apercu/espace-nuit" variant="secondary">
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Nouveau mariage
        </ButtonLink>
      </div>
      <div className="grid gap-4">
        <Card>
          <p className="text-sm text-accent">0 jour</p>
          <h2 className="mt-2 text-2xl">Léa & Hugo</h2>
          <p className="mt-2 text-sm text-muted">24 avril 2027 · Château de la Louvière</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-accent text-accent">0</span>
            <span className="text-sm text-muted">Contrat signé · à faire</span>
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button type="button">Ouvrir l&apos;espace</Button>
            <Button type="button" variant="secondary">Inviter le couple</Button>
          </div>
        </Card>
      </div>

      <div className="mt-10">
        <PageHeader
          eyebrow="Espace prestataire"
          title="Coffre-fort"
          description="Les pièces que vous fournissez souvent. Vous les partagez ensuite, mariage par mariage."
        />
        <Card className="grid gap-3">
          <h2 className="text-lg font-semibold">Ajouter une pièce</h2>
          <Field label="Intitulé">
            <TextInput name="title" placeholder="Attestation RC Pro" />
          </Field>
          <Field label="Catégorie">
            <SelectInput name="category" defaultValue="rc_pro">
              <option value="rc_pro">Assurance RC Pro</option>
              <option value="kbis">Kbis</option>
            </SelectInput>
          </Field>
          <Button type="button">Enregistrer la pièce</Button>
        </Card>
      </div>

      <nav
        aria-label="Navigation générale"
        data-vow-tabbar=""
        className="fixed inset-x-0 bottom-0 z-[70] flex overflow-x-auto border-t border-line bg-ivory px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-muted md:hidden"
      >
        {["Mariages", "Messages", "Coffre-fort", "Réglages"].map((label) => (
          <span key={label} className="flex min-h-12 flex-1 items-center justify-center text-xs">
            {label}
          </span>
        ))}
      </nav>
    </div>
    </>
  );
}
