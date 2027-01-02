import { notFound } from "next/navigation";
import { CatalogForm } from "@/components/wedding/catalog-form";
import { ContractEditor } from "@/components/wedding/contract-editor";
import { ContractSignForm } from "@/components/wedding/contract-sign-form";
import { ContractTemplateForm } from "@/components/wedding/contract-template-form";
import { QuoteEditor } from "@/components/wedding/quote-editor";
import { QuoteResponse } from "@/components/wedding/quote-response";
import { DEFAULT_CONTRACT_BODY } from "@/lib/domain/contract-merge";
import { WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";

const SCREENS = ["devis", "catalogue", "contrat", "signature", "couple", "acompte", "modele"] as const;

export default async function CyclePreviewPage({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV !== "development" && process.env.SCREENSHOT_PREVIEWS !== "true") notFound();
  const { screen } = await params;
  if (!SCREENS.includes(screen as (typeof SCREENS)[number])) notFound();
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4 bg-ivory px-5 py-8 text-ink" style={{ fontFamily: "var(--font-jost), Jost, sans-serif" }}>
      {screen === "devis" ? (
        <QuoteEditor
          weddingId="preview"
          quoteId={null}
          catalog={[{ id: "c1", title: "Album 30x30", description: "Lin ivoire", unit_price_cents: 45000, default_quantity: 1, kind: "option" }]}
          initial={{
            title: "Reportage du mariage",
            notes: "",
            depositKind: "percent",
            depositValue: 30,
            discountKind: "percent",
            discountValue: 0,
            validUntil: "2027-02-02",
            lines: [
              {
                kind: "service",
                title: "Reportage journée",
                description: "Du matin à la soirée",
                quantity: 1,
                unitPriceCents: 180000,
                discountPercent: 10,
                discountCents: 0,
                optional: false,
                selected: true,
              },
              {
                kind: "copyright",
                title: "Cession de droits d'auteur",
                description: "Usage privé inclus, extensions facturées",
                quantity: 1,
                unitPriceCents: 0,
                discountPercent: 0,
                discountCents: 0,
                optional: false,
                selected: true,
              },
            ],
          }}
        />
      ) : null}
      {screen === "catalogue" ? (
        <>
          <h1 className="text-3xl font-semibold">Catalogue de prestations</h1>
          <CatalogForm />
        </>
      ) : null}
      {screen === "modele" ? (
        <>
          <h1 className="text-3xl font-semibold">Modèle de contrat</h1>
          <ContractTemplateForm title="Contrat de prestation" body={DEFAULT_CONTRACT_BODY} />
        </>
      ) : null}
      {screen === "contrat" ? (
        <>
          <h1 className="text-3xl font-semibold">Contrat de prestation</h1>
          <p className="text-sm text-muted">Brouillon · à relire</p>
          <ContractEditor contractId="preview" title="Contrat de prestation" body={`${DEFAULT_CONTRACT_BODY}\n\nAnnexe — Formulaire type de rétractation\n${WITHDRAWAL_FORM}`} />
        </>
      ) : null}
      {screen === "signature" ? (
        <>
          <h1 className="text-3xl font-semibold">Signature du contrat</h1>
          <p className="text-sm">Marié · En attente · Prestataire · En attente</p>
          <ContractSignForm contractId="preview" />
        </>
      ) : null}
      {screen === "couple" ? (
        <>
          <h1 className="text-3xl font-semibold">Devis, signature et paiement</h1>
          <p>Reportage du mariage · 1 800,00 € · À accepter</p>
          <QuoteResponse quoteId="preview" weddingId="preview" title="Reportage du mariage" options={[{ id: "o1", title: "Album 30x30" }]} />
        </>
      ) : null}
      {screen === "acompte" ? (
        <>
          <h1 className="text-3xl font-semibold">Acompte</h1>
          <p>Le lien de paiement est préparé. Le paiement en ligne reste fermé tant que Stripe n&apos;est pas activé.</p>
          <p>Facture d&apos;acompte · 540,00 €</p>
        </>
      ) : null}
    </div>
  );
}
