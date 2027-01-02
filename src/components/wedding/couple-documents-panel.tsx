import { QuoteResponse } from "@/components/wedding/quote-response";
import { coupleInvoiceDisplayCents, vatExemptMention } from "@/lib/domain/finance";
import { quoteStatusLabel } from "@/lib/domain/quotes";
import { CGV_TEXT, WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";
import { formatEuros } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";

function frenchStatus(status: string): string {
  if (status === "paid") return "Payée";
  if (status === "pending") return "En attente";
  return quoteStatusLabel(status, "couple");
}

export async function CoupleDocumentsPanel({ weddingId }: { weddingId: string }) {
  const supabase = await createClient();
  const [{ data: quotes }, { data: invoices }, { data: contracts }] = await Promise.all([
    supabase.from("quotes").select("id, title, amount_cents, status, number").eq("wedding_id", weddingId).neq("status", "draft"),
    supabase.from("invoices").select("id, wedding_id, quote_id, title, amount_cents, status, number, vendor_id, vat_exempt").eq("wedding_id", weddingId),
    supabase.from("wedding_contracts").select("id, quote_id, title, status").eq("wedding_id", weddingId).neq("status", "draft"),
  ]);
  const quoteIds = (quotes ?? []).map((quote) => quote.id);
  const { data: optionLines } = quoteIds.length
    ? await supabase.from("quote_lines").select("id, quote_id, title, optional, kind").in("quote_id", quoteIds)
    : { data: [] };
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
  return (
    <section className="mk-page" style={{ paddingTop: 0 }}>
      <h2 style={{ fontWeight: 300, fontSize: "1.6rem" }}>Devis, signature et paiement</h2>
      {(quotes ?? []).map((quote) => (
        <article key={quote.id} className="mk-line" style={{ display: "grid", gap: "0.6rem" }}>
          <p>
            {quote.title} · {formatEuros(quote.amount_cents)} · {frenchStatus(quote.status)}
          </p>
          <a className="mk-btn-outline" href={`/api/quotes/${quote.id}/pdf`}>
            Télécharger le devis
          </a>
          {quote.status === "sent" ? (
            <QuoteResponse
              quoteId={quote.id}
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
