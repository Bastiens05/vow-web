import { QuoteResponse } from "@/components/wedding/quote-response";
import { coupleInvoiceDisplayCents, vatExemptMention } from "@/lib/domain/finance";
import { quoteStatusLabel } from "@/lib/domain/quotes";
import { CGV_TEXT, WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";
import { formatEuros } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";
import { loadQuoteAssignments } from "@/server/copyright-assignment";

async function CoupleQuoteLine({
  quote,
  weddingId,
}: {
  quote: { id: string; title: string; amount_cents: number; status: string };
  weddingId: string;
}) {
  const assignments = await loadQuoteAssignments(quote.id);
  return (
    <article className="mk-line" style={{ display: "grid", gap: "0.6rem" }}>
      <p>
        {quote.title} · {formatEuros(quote.amount_cents)} · {frenchStatus(quote.status)}
      </p>
      <a className="mk-btn-outline" href={`/api/quotes/${quote.id}/pdf`}>
        Télécharger le devis
      </a>
      {quote.status === "sent" ? (
        <QuoteResponse quoteId={quote.id} weddingId={weddingId} title={quote.title} assignmentText={assignments.map((row) => row.clause_text).join("\n\n")} />
      ) : null}
    </article>
  );
}

function frenchStatus(status: string): string {
  if (status === "paid") return "Payée";
  if (status === "pending") return "En attente";
  return quoteStatusLabel(status, "couple");
}

export async function CoupleDocumentsPanel({ weddingId }: { weddingId: string }) {
  const supabase = await createClient();
  const [{ data: quotes }, { data: invoices }] = await Promise.all([
    supabase.from("quotes").select("id, title, amount_cents, status, number").eq("wedding_id", weddingId).neq("status", "draft"),
    supabase.from("invoices").select("id, wedding_id, quote_id, title, amount_cents, status, number, vendor_id, vat_exempt").eq("wedding_id", weddingId),
  ]);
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
        <CoupleQuoteLine key={quote.id} quote={quote} weddingId={weddingId} />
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
