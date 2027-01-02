import { QuoteResponse } from "@/components/wedding/quote-response";
import { coupleInvoiceDisplayCents, vatExemptMention } from "@/lib/domain/finance";
import { quoteStatusLabel } from "@/lib/domain/quotes";
import { CGV_TEXT, WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";
import { formatEuros } from "@/lib/domain/money";
import { quoteLineDisplayLines, vatMentionForRegime, type QuoteLineInput } from "@/lib/domain/quote-lines";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";
import { loadQuoteAssignments } from "@/server/copyright-assignment";

function frenchStatus(status: string): string {
  if (status === "paid") return "Payée";
  if (status === "pending") return "En attente";
  return quoteStatusLabel(status, "couple");
}

export async function CoupleDocumentsPanel({ weddingId }: { weddingId: string }) {
  const supabase = await createClient();
  const [{ data: quotes }, { data: invoices }, { data: contracts }] = await Promise.all([
    supabase.from("quotes").select("id, title, amount_cents, status, number, vendor_id, vat_exempt, vat_rate").eq("wedding_id", weddingId).neq("status", "draft"),
    supabase.from("invoices").select("id, wedding_id, quote_id, title, amount_cents, status, number, vendor_id, vat_exempt").eq("wedding_id", weddingId),
    supabase.from("wedding_contracts").select("id, quote_id, title, status").eq("wedding_id", weddingId).neq("status", "draft"),
  ]);
  const quoteIds = (quotes ?? []).map((quote) => quote.id);
  const { data: optionLines } = quoteIds.length
    ? await supabase
        .from("quote_lines")
        .select("id, quote_id, title, optional, kind, quantity, unit_price_cents, discount_percent, discount_cents, selected")
        .in("quote_id", quoteIds)
    : { data: [] };
  const quoteVendorIds = [...new Set((quotes ?? []).map((quote) => quote.vendor_id))];
  const quoteVat = Object.fromEntries(
    await Promise.all(
      quoteVendorIds.map(async (vendorId) => {
        const settings = await loadDocumentSettings(vendorId);
        return [
          vendorId,
          vatMentionForRegime({
            vatExempt: settings.vatFranchise,
            vatRate: settings.vatFranchise ? 0 : 20,
            mention: settings.vatMention,
          }),
        ] as const;
      }),
    ),
  );
  const invoiceIds = (invoices ?? []).map((invoice) => invoice.id);
  const { data: payments } = invoiceIds.length
    ? await supabase.from("invoice_payments").select("invoice_id, kind, amount_cents").in("invoice_id", invoiceIds)
    : { data: [] };
  const vendorIds = [...new Set((invoices ?? []).map((invoice) => invoice.vendor_id))];
  const mentions = Object.fromEntries(
    await Promise.all(
      vendorIds.map(async (vendorId) => [vendorId, vatExemptMention((await loadDocumentSettings(vendorId)).vatMention)] as const),
    ),
  );
  const assignmentsByQuote: Record<string, string> = Object.fromEntries(
    await Promise.all(
      (quotes ?? [])
        .filter((quote) => quote.status === "sent")
        .map(async (quote) => {
          const assignments = await loadQuoteAssignments(quote.id);
          return [quote.id, assignments.map((row) => row.clause_text).join("\n\n")] as const;
        }),
    ),
  );
  return (
    <section className="mk-page" style={{ paddingTop: 0 }}>
      <h2 style={{ fontWeight: 300, fontSize: "1.6rem" }}>Devis, signature et paiement</h2>
      {(quotes ?? []).map((quote) => (
        <article key={quote.id} className="mk-line" style={{ display: "grid", gap: "0.6rem" }}>
          <p>
            {quote.title} · {formatEuros(quote.amount_cents)} · {frenchStatus(quote.status)}
            {quoteVat[quote.vendor_id] ? ` · ${quoteVat[quote.vendor_id]}` : ""}
          </p>
          <ul className="grid gap-2 text-sm">
            {(optionLines ?? [])
              .filter((line) => line.quote_id === quote.id)
              .map((line) => {
                const input: QuoteLineInput = {
                  kind: (line.kind as QuoteLineInput["kind"]) || "service",
                  title: line.title,
                  description: "",
                  quantity: Number(line.quantity),
                  unitPriceCents: line.unit_price_cents,
                  discountPercent: Number(line.discount_percent),
                  discountCents: Number(line.discount_cents ?? 0),
                  optional: line.optional,
                  selected: line.selected,
                };
                return (
                  <li key={line.id}>
                    <p>{line.title}</p>
                    {quoteLineDisplayLines(input, formatEuros).map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </li>
                );
              })}
          </ul>
          <a className="mk-btn-outline" href={`/api/quotes/${quote.id}/pdf`}>
            Télécharger le devis
          </a>
          {quote.status === "sent" ? (
            <QuoteResponse
              quoteId={quote.id}
              assignmentText={assignmentsByQuote[quote.id]}
              weddingId={weddingId}
              title={quote.title}
              options={(optionLines ?? [])
                .filter((line) => line.quote_id === quote.id && (line.optional || line.kind === "option"))
                .map((line) => ({ id: line.id, title: line.title }))}
            />
          ) : null}
          {(contracts ?? [])
            .filter((contract) => contract.quote_id === quote.id)
            .map((contract) => (
              <a key={contract.id} className="mk-btn-outline" href={`/mariage/${weddingId}/contrat/${contract.id}`}>
                Contrat · {contract.status === "signed" ? "Signé" : "À signer"}
              </a>
            ))}
        </article>
      ))}
      {(invoices ?? []).map((invoice) => (
        <p key={invoice.id} className="mk-line">
          <span style={{ flex: 1 }}>
            Facture {invoice.title} · {formatEuros(coupleInvoiceDisplayCents(invoice, invoices ?? [], payments ?? []))} · {frenchStatus(invoice.status)}
            {invoice.vat_exempt === false ? "" : ` · ${mentions[invoice.vendor_id] ?? vatExemptMention()}`}
          </span>
          <a className="mk-btn-outline" href={`/api/invoices/${invoice.id}/pdf`}>
            PDF
          </a>
        </p>
      ))}
      <details className="mk-legal">
        <summary>Formulaire de rétractation et CGV</summary>
        <p>Le délai de rétractation est de 14 jours pour un contrat conclu à distance.</p>
        <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{WITHDRAWAL_FORM}</pre>
        <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{CGV_TEXT}</pre>
        <p>
          <a href="/cgu">Télécharger / lire les CGV</a>
        </p>
      </details>
    </section>
  );
}
