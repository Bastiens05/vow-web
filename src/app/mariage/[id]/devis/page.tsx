import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatLongDate } from "@/lib/domain/format";
import { documentNumber, formatEuros } from "@/lib/domain/money";
import { stripeEnabled } from "@/server/stripe";
import { createClient } from "@/lib/supabase/server";
import { payDeposit, setQuoteStatus } from "@/server/actions/ledger";
import { AcceptQuoteForm } from "@/components/wedding/accept-quote-form";
import { getWeddingSpace } from "@/server/data";
import { AgreedPriceForm, QuoteForm, DepositForm } from "@/components/wedding/ledger-forms";
import { BillingDesk } from "@/components/vendor/billing-desk";
import { TeslaEmpty, TeslaProgress, TeslaTabs } from "@/components/tesla/tesla-ui";
import { loadBillingDesk, loadWeddingBillingDocuments } from "@/server/billing-documents";

export const metadata: Metadata = { title: "Devis" };

function centsInput(cents: number): string {
  const euros = cents / 100;
  return Number.isInteger(euros) ? String(euros) : euros.toFixed(2).replace(".", ",");
}

const QUOTE_LABEL: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyé",
  accepted: "Accepté",
  invoiced: "Facturé",
};

export default async function QuotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paiement?: string; facture?: string; onglet?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const onglet = query.onglet === "factures" || query.onglet === "avoirs" ? query.onglet : "devis";
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const vendorId = space.session.vendor?.id;
  const coupleView = space.role === "couple" || space.actingAsCouple;
  const [quotes, deposits] = await Promise.all([
    supabase.from("quotes").select("*").eq("wedding_id", id).order("number"),
    supabase.from("deposits").select("*").eq("wedding_id", id).order("due_on"),
  ]);
  const canWrite = space.host && Boolean(vendorId) && !coupleView;
  const desk = vendorId ? await loadBillingDesk(vendorId, id) : null;
  const coupleDocuments = coupleView ? (await loadWeddingBillingDocuments(id)).filter((document) => document.status === "issued") : [];
  const visibleQuotes = (quotes.data ?? []).filter((quote) => (coupleView ? quote.status !== "draft" : true));
  const agreed = [...(quotes.data ?? [])].reverse().find((quote) => quote.vendor_id === vendorId && quote.status !== "invoiced");
  const agreedAmount = agreed ? centsInput(agreed.amount_cents) : "";
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 pb-[calc(var(--vow-tab-height,4.75rem)+env(safe-area-inset-bottom,0px)+2.5rem)] md:pb-8">
      <TeslaTabs
        active={onglet}
        tabs={[
          { id: "devis", label: "Devis", href: `/mariage/${id}/devis` },
          { id: "factures", label: "Factures", href: `/mariage/${id}/devis?onglet=factures` },
          { id: "avoirs", label: "Avoirs", href: `/mariage/${id}/devis?onglet=avoirs` },
        ]}
      />
      <Card>
        <h1>Devis et factures</h1>
        {query.facture === "erreur" ? (
          <div className="mt-4">
            <Alert>La facture n&apos;a pas pu être créée.</Alert>
          </div>
        ) : null}
        {query.paiement === "ferme" ? (
          <div className="mt-4">
            <Alert>Le paiement en ligne n&apos;est pas ouvert. L&apos;acompte reste noté ici.</Alert>
          </div>
        ) : null}
      </Card>

      {onglet === "devis" ? (
      <section className="grid gap-4 lg:grid-cols-2">
        <h2 className="sr-only">Devis</h2>
        {visibleQuotes.length === 0 ? <TeslaEmpty title="Aucun devis">Les devis de ce mariage apparaîtront ici.</TeslaEmpty> : null}
        {visibleQuotes.map((quote) => {
          const year = new Date(quote.created_at).getFullYear();
          return (
            <Card key={quote.id} className="space-y-3">
              <p className="text-xs text-muted">{documentNumber("D", year, quote.number)}</p>
              <h3 className="text-xl font-semibold">{quote.title}</h3>
              <p>{formatEuros(quote.amount_cents)} · {QUOTE_LABEL[quote.status] ?? quote.status}</p>
              <div className="flex flex-wrap gap-2">
                <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" href={`/api/quotes/${quote.id}/pdf`}>PDF</a>
                {canWrite && quote.status === "draft" ? (
                  <form action={setQuoteStatus}>
                    <input type="hidden" name="id" value={quote.id} />
                    <input type="hidden" name="wedding_id" value={id} />
                    <input type="hidden" name="status" value="sent" />
                    <Button type="submit" variant="secondary">Envoyer</Button>
                  </form>
                ) : null}
                {canWrite && quote.status === "sent" ? (
                  <form action={setQuoteStatus}>
                    <input type="hidden" name="id" value={quote.id} />
                    <input type="hidden" name="wedding_id" value={id} />
                    <input type="hidden" name="status" value="accepted" />
                    <Button type="submit" variant="secondary">Marquer accepté</Button>
                  </form>
                ) : null}
                {coupleView && quote.status === "sent" ? <AcceptQuoteForm quoteId={quote.id} weddingId={id} /> : null}
              </div>
            </Card>
          );
        })}
      </section>
      ) : null}

      {onglet === "devis" && visibleQuotes[0] ? (
        <TeslaProgress
          label="Suivi du devis"
          detail={QUOTE_LABEL[visibleQuotes[0].status] ?? visibleQuotes[0].status}
          value={visibleQuotes[0].status === "invoiced" ? 100 : visibleQuotes[0].status === "accepted" ? 70 : visibleQuotes[0].status === "sent" ? 40 : 15}
        />
      ) : null}

      {onglet !== "devis" && desk ? (
        <BillingDesk
          weddingId={id}
          quotes={(quotes.data ?? [])
            .filter((quote) => quote.vendor_id === vendorId)
            .map((quote) => ({ id: quote.id, title: quote.title, status: quote.status, amountCents: quote.amount_cents }))}
          ready={desk.ready}
          reason={desk.ready ? "" : desk.reason}
          documents={desk.ready ? desk.documents : []}
          canWrite={canWrite}
          kindFilter={onglet === "avoirs" ? "credit_note" : "invoice"}
        />
      ) : null}

      {onglet === "avoirs" && (!desk || (desk.ready && desk.documents.every((document) => document.kind !== "credit_note"))) ? (
        <TeslaEmpty title="Aucun avoir">Les avoirs de ce mariage apparaîtront ici.</TeslaEmpty>
      ) : null}

      {onglet !== "devis" && coupleView ? (
        <section className="grid gap-4">
          <h2 className="font-serif text-3xl">Factures</h2>
          {coupleDocuments.filter((document) => (onglet === "avoirs" ? document.kind === "credit_note" : document.kind === "invoice")).map((document) => (
            <Card key={document.id} className="space-y-2">
              <p className="text-xs text-muted">{document.number_label}</p>
              <h3 className="text-xl font-semibold">{document.kind === "credit_note" ? "Avoir" : "Facture"}</h3>
              <p>{formatEuros(document.kind === "credit_note" ? -document.ttc_cents : document.ttc_cents)} · {document.kind === "credit_note" ? "Émis" : "Émise"}</p>
              {document.kind === "invoice" ? <p className="text-sm">Nature de l&apos;opération : {document.operation_nature}</p> : null}
              {document.vat_regime === "standard" && document.seller_snapshot && typeof document.seller_snapshot === "object" && "vatNumber" in document.seller_snapshot && document.seller_snapshot.vatNumber ? (
                <p className="text-sm">N° TVA : {String(document.seller_snapshot.vatNumber)}</p>
              ) : null}
              {document.kind === "invoice" && document.due_on ? <p className="text-sm">Échéance : {formatLongDate(document.due_on)}</p> : null}
              {document.kind === "invoice" ? <p className="text-sm">Reste à payer {formatEuros(Math.max(0, document.ttc_cents - document.deposit_cents))}</p> : null}
              <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" href={`/api/billing-documents/${document.id}/pdf`}>PDF</a>
            </Card>
          ))}
        </section>
      ) : null}

      {onglet === "avoirs" && coupleView && coupleDocuments.every((document) => document.kind !== "credit_note") ? (
        <TeslaEmpty title="Aucun avoir">Les avoirs de ce mariage apparaîtront ici.</TeslaEmpty>
      ) : null}

      {onglet === "devis" ? (
      <section className="grid gap-4">
        <h2 className="font-serif text-3xl">Acomptes</h2>
        {(deposits.data ?? []).length === 0 ? <p className="text-sm text-muted">Aucun acompte noté.</p> : null}
        {(deposits.data ?? []).map((deposit) => (
          <Card key={deposit.id} className="space-y-2">
            <h3 className="text-xl font-semibold">Acompte {formatEuros(deposit.amount_cents)}</h3>
            <p className="text-sm text-muted">Échéance {formatLongDate(deposit.due_on)} · {deposit.status === "pending" ? "À venir" : deposit.status === "reminded" ? "Relancé" : deposit.status === "paid" ? "Payé" : "Annulé"}</p>
            {!stripeEnabled() ? <p className="text-sm">Paiement en ligne fermé.</p> : null}
            {space.actingAsCouple && deposit.status !== "paid" ? (
              <form action={payDeposit}>
                <input type="hidden" name="id" value={deposit.id} />
                <input type="hidden" name="wedding_id" value={id} />
                <Button type="submit">{stripeEnabled() ? "Payer l'acompte" : "Paiement en ligne fermé"}</Button>
              </form>
            ) : null}
          </Card>
        ))}
      </section>
      ) : null}

      {onglet === "devis" && canWrite ? (
        <section className="grid gap-4">
          <h2 className="font-serif text-3xl">Préparer un devis</h2>
          <AgreedPriceForm weddingId={id} amount={agreedAmount} />
          <QuoteForm weddingId={id} category={space.session.vendor?.category ?? null} />
          <DepositForm weddingId={id} />
        </section>
      ) : null}
    </div>
  );
}
