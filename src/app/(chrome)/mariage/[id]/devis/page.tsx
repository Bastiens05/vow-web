import Link from "next/link";
import { redirect } from "next/navigation";
import { QuoteForm } from "@/components/wedding/ledger-forms";
import { formatEuros } from "@/lib/domain/money";
import { quoteStatusLabel } from "@/lib/domain/quotes";
import { weddingPaymentSummary } from "@/lib/domain/wedding-payments";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { loadDocumentSettings } from "@/server/document-settings";
import { coupleFullNames, weddingTitle } from "@/lib/domain/format";

export default async function WeddingQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple || space.role === "couple") redirect(`/mariage/${id}/documents`);
  const vendorId = space.session.vendor?.id ?? null;
  const supabase = await createClient();
  const [{ data: quotes }, { data: invoices }, { data: payments }, { data: deposits }] = await Promise.all([
    supabase.from("quotes").select("id, title, status, amount_cents, number").eq("wedding_id", id).order("created_at", { ascending: false }),
    vendorId
      ? supabase.from("invoices").select("id, title, status, amount_cents, number, due_on").eq("wedding_id", id).eq("vendor_id", vendorId).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("invoice_payments").select("kind, amount_cents").eq("wedding_id", id).eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
    vendorId
      ? supabase.from("deposits").select("amount_cents, status, due_on").eq("wedding_id", id).eq("vendor_id", vendorId)
      : Promise.resolve({ data: [] }),
  ]);
  const money = weddingPaymentSummary({
    quotes: quotes ?? [],
    payments: payments ?? [],
    invoices: invoices ?? [],
    deposits: deposits ?? [],
  });

  return (
    <div className="mqv-ledger">
      <section className="mqv-block">
        <h2>Devis et factures</h2>
        {money.totalCents > 0 ? (
          <p className="mqv-pay-note">
            {formatEuros(money.paidCents)} encaissés sur {formatEuros(money.totalCents)}. Reste {formatEuros(money.remainingCents)}.
          </p>
        ) : (quotes ?? []).length === 0 ? (
          <p className="mqv-pay-note">Aucun devis pour ce mariage.</p>
        ) : null}
        {(quotes ?? []).length === 0 ? <p className="mqv-pay-note">Créez le devis de ce mariage ci-dessous.</p> : null}
        <ul className="mqv-ledger-list">
          {(quotes ?? []).map((quote) => (
            <li key={quote.id}>
              <span>
                {quote.title}
                <small>{quoteStatusLabel(quote.status)}</small>
              </span>
              <strong>{formatEuros(quote.amount_cents)}</strong>
              <a href={`/mariage/${id}/devis/${quote.id}`}>Ouvrir</a>
              <a href={`/api/quotes/${quote.id}/pdf`}>PDF</a>
            </li>
          ))}
        </ul>
        <ul className="mqv-ledger-list">
          {(invoices ?? []).map((invoice) => (
            <li key={invoice.id}>
              <span>
                {invoice.title}
                <small>{invoice.status === "paid" ? "Payée" : "À régler"}</small>
              </span>
              <strong>{formatEuros(invoice.amount_cents)}</strong>
              <a href={`/api/invoices/${invoice.id}/pdf`}>PDF</a>
            </li>
          ))}
        </ul>
        <p className="mqv-pay-note">
          <Link href={`/dossiers?mariage=${id}&fiche=1`}>Ouvrir le dossier complet</Link>
        </p>
      </section>
      <p className="mqv-pay-note">
        <Link href={`/mariage/${id}/devis/nouveau`}>Créer un devis à plusieurs lignes</Link>
        {" · "}
        <Link href={`/mariage/${id}/catalogue`}>Catalogue</Link>
        {" · "}
        <Link href="/reglages/contrat">Modèle de contrat</Link>
      </p>
        <QuoteForm
          weddingId={id}
          category={space.session.vendor?.category ?? null}
          assignment={
            space.session.vendor
              ? {
                  authorName: space.session.profile.full_name || space.session.vendor.business_name,
                  companyName: space.session.vendor.business_name,
                  beneficiary:
                    coupleFullNames(
                      space.wedding.partner_one_name,
                      space.wedding.partner_one_last_name,
                      space.wedding.partner_two_name,
                      space.wedding.partner_two_last_name,
                    ) || weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name),
                  vatExempt: (await loadDocumentSettings(space.session.vendor.id)).vatFranchise,
                  vatNumber: "",
                  weddingLabel: `leur mariage du ${space.wedding.wedding_date ?? "date à fixer"}`,
                }
              : null
          }
        />
    </div>
  );
}
