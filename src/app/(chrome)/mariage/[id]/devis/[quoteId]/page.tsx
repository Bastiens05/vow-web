import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { QuoteEditor } from "@/components/wedding/quote-editor";
import { contractStatusLabel } from "@/lib/domain/contract-sign";
import { formatEuros } from "@/lib/domain/money";
import { linesOrLegacy, quoteLineDisplayLines, quoteTotals, quoteValidUntil, vatMentionForRegime } from "@/lib/domain/quote-lines";
import { quoteStatusLabel } from "@/lib/domain/quotes";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { loadQuoteLines } from "@/server/quote-cycle";
import { loadDocumentSettings } from "@/server/document-settings";
import { duplicateQuote, saveQuoteAsTemplate } from "@/server/actions/quote-cycle";
import { setQuoteStatus } from "@/server/actions/ledger";

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string; quoteId: string }> }) {
  const { id, quoteId } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple || space.role === "couple") redirect(`/mariage/${id}/documents`);
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote || quote.wedding_id !== id) notFound();
  const [{ data: catalog }, lines, { data: contract }] = await Promise.all([
    space.session.vendor
      ? supabase.from("quote_catalog_items").select("id, title, description, unit_price_cents, default_quantity, kind").eq("vendor_id", space.session.vendor.id)
      : Promise.resolve({ data: [] }),
    loadQuoteLines(quoteId),
    supabase.from("wedding_contracts").select("id, status").eq("quote_id", quoteId).maybeSingle(),
  ]);
  const settings = space.session.vendor ? await loadDocumentSettings(space.session.vendor.id) : null;
  const vat = settings
    ? vatMentionForRegime({ vatExempt: settings.vatFranchise, vatRate: settings.vatFranchise ? 0 : 20, mention: settings.vatMention })
    : "";
  const displayLines = linesOrLegacy(lines, quote.title, quote.amount_cents);
  const validUntil = quoteValidUntil(quote.valid_until, quote.created_at);
  const totals = quoteTotals(displayLines, { kind: quote.discount_kind === "amount" ? "amount" : "percent", value: quote.discount_value ?? 0 });
  const shownTotal = lines.length ? totals.totalCents : quote.amount_cents;
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <p className="text-sm text-muted">
        {quoteStatusLabel(quote.status)} · {formatEuros(shownTotal)}
        {` · valable jusqu'au ${validUntil}`}
        {vat ? ` · ${vat}` : ""}
      </p>
      {quote.status === "draft" ? (
        <QuoteEditor
          weddingId={id}
          quoteId={quote.id}
          catalog={catalog ?? []}
          vatMention={vat}
          initial={{
            title: quote.title,
            notes: quote.notes ?? "",
            depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
            depositValue: quote.deposit_value ?? 30,
            discountKind: quote.discount_kind === "amount" ? "amount" : "percent",
            discountValue: quote.discount_value ?? 0,
            validUntil,
            lines: displayLines,
          }}
        />
      ) : (
        <section className="rounded-3xl border border-line bg-paper p-6">
          <h2 className="text-lg font-semibold">{quote.title}</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {displayLines.map((line) => (
              <li key={line.id ?? line.title}>
                <p>{line.title}{line.optional ? " · option" : ""}</p>
                {quoteLineDisplayLines(line, formatEuros).map((text) => (
                  <p key={text} className="text-muted">{text}</p>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            Remise : {formatEuros(lines.length ? totals.discountCents : 0)}
            {" · "}
            Total : {formatEuros(shownTotal)}
          </p>
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <a className="underline" href={`/api/quotes/${quote.id}/pdf`}>
          Télécharger le PDF
        </a>
        <form action={duplicateQuote}>
          <input type="hidden" name="id" value={quote.id} />
          <input type="hidden" name="wedding_id" value={id} />
          <button className="underline" type="submit">
            Dupliquer
          </button>
        </form>
        <form action={saveQuoteAsTemplate}>
          <input type="hidden" name="id" value={quote.id} />
          <button className="underline" type="submit">
            Enregistrer comme modèle
          </button>
        </form>
        {quote.status === "draft" ? (
          <form action={setQuoteStatus}>
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="wedding_id" value={id} />
            <input type="hidden" name="status" value="sent" />
            <button className="underline" type="submit">
              Envoyer le devis
            </button>
          </form>
        ) : null}
        {contract ? (
          <Link className="underline" href={`/mariage/${id}/contrat/${contract.id}`}>
            Contrat · {contractStatusLabel(contract.status)}
          </Link>
        ) : null}
        <Link className="underline" href={`/mariage/${id}/devis`}>
          Retour aux devis
        </Link>
      </div>
    </div>
  );
}
