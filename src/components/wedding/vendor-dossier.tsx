import Link from "next/link";
import { PracticalBoard } from "@/components/wedding/practical-board";
import { SignaturePanel } from "@/components/wedding/signature-panel";
import { Card } from "@/components/ui/card";
import { categoryLabel, isVendorCategory, type VendorCategory } from "@/lib/domain/categories";
import { canSeeSheet } from "@/lib/domain/trades";
import { stripeEnabled } from "@/server/stripe";
import { DocumentRequests } from "@/components/wedding/document-requests-panel";
import { SharedVault } from "@/components/wedding/shared-vault";
import { invoiceLooksPaid, isAcompteInvoice, ledgerRowsForVendor } from "@/lib/domain/couple-ledger";
import { createClient } from "@/lib/supabase/server";
import { getPracticalSheet } from "@/server/data";

export async function VendorDossier({
  weddingId,
  vendorId,
  couple,
  businessName,
  fullName,
  category,
  phone,
  email,
  fallbackCategory,
}: {
  weddingId: string;
  vendorId: string;
  couple: boolean;
  businessName: string | null;
  fullName: string | null;
  category: string | null;
  phone: string | null;
  email: string | null;
  fallbackCategory: VendorCategory | null;
}) {
  const tradeCategory = category && isVendorCategory(category) ? category : fallbackCategory;
  const trade = tradeCategory ? categoryLabel(tradeCategory) : "Prestataire";
  const name = businessName || fullName || "Prestataire";
  const showPhotos = tradeCategory !== null && canSeeSheet("vendor", tradeCategory, "photos");
  const showGuests = tradeCategory !== null && canSeeSheet("vendor", tradeCategory, "guests");
  const sheet = await getPracticalSheet(weddingId, { photos: showPhotos, guests: showGuests });
  const supabase = await createClient();
  const { data: profile } = await supabase.from("vendor_profiles").select("id").eq("user_id", vendorId).maybeSingle();
  const [{ data: depositRows }, { data: invoiceRows }, { data: directory }] = await Promise.all([
    supabase.from("deposits").select("id, vendor_id, amount_cents, status").eq("wedding_id", weddingId),
    supabase.from("invoices").select("id, vendor_id, title, amount_cents, status, seller_name").eq("wedding_id", weddingId),
    supabase.rpc("wedding_directory", { p_wedding_id: weddingId }),
  ]);
  const vendorCount = (directory ?? []).filter((person) => person.member_role === "vendor").length;
  const ledgerFilter = { vendorProfileId: profile?.id ?? null, businessName, vendorCount };
  const deposits = ledgerRowsForVendor(depositRows ?? [], ledgerFilter);
  const ledgerAcomptes = ledgerRowsForVendor(invoiceRows ?? [], ledgerFilter).filter(isAcompteInvoice);
  const invoiceIds = ledgerAcomptes.map((invoice) => invoice.id);
  const { data: payments } = invoiceIds.length
    ? await supabase.from("invoice_payments").select("invoice_id, amount_cents").in("invoice_id", invoiceIds)
    : { data: [] };
  const { data: signatures } = await supabase.from("signature_requests").select("*").eq("wedding_id", weddingId).eq("requested_by", vendorId);
  return (
    <section id={vendorId} className="grid min-w-0 max-w-full gap-4">
      <header>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">{trade}</p>
        <h2 className="mt-1 break-words text-3xl font-semibold tracking-tight">
          {name} · {trade}
        </h2>
        {phone || email ? <p className="mt-2 break-words text-sm text-muted">{[phone, email].filter(Boolean).join(" · ")}</p> : null}
      </header>
      <Card>
        <DocumentRequests weddingId={weddingId} vendorUserId={vendorId} vendorName={name} couple={couple} />
        <SharedVault weddingId={weddingId} vendorUserId={vendorId} today={new Date().toISOString().slice(0, 10)} />
      </Card>
      <Card>
        <h3 className="text-lg font-semibold tracking-tight">Contrats</h3>
        {(signatures ?? []).length === 0 ? <p className="mt-3 text-sm text-muted">Aucun contrat à signer.</p> : null}
        {(signatures ?? []).map((request) => (
          <div key={request.id} className="mt-4 border-t border-line pt-4">
            <p className="text-sm">{request.status === "signed" ? "Signé" : "À signer"}</p>
            {couple && request.status !== "signed" ? <SignaturePanel requestId={request.id} weddingId={weddingId} /> : null}
          </div>
        ))}
      </Card>
      <Card>
        <h3 className="text-lg font-semibold tracking-tight">Paiement</h3>
        {deposits.length === 0 && ledgerAcomptes.length === 0 ? <p className="mt-3 text-sm text-muted">Aucun acompte pour l&apos;instant.</p> : null}
        <ul className="mt-3 space-y-2 text-sm">
          {ledgerAcomptes.map((invoice) => (
            <li key={invoice.id}>
              {(invoice.amount_cents / 100).toLocaleString("fr-FR")} € · {invoiceLooksPaid(invoice, payments ?? []) ? "Payé" : "À régler"}
            </li>
          ))}
          {deposits.map((deposit) => (
            <li key={deposit.id}>
              {(deposit.amount_cents / 100).toLocaleString("fr-FR")} € · {deposit.status === "paid" ? "Payé" : deposit.status === "pending" ? "En attente" : "À régler"}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">{stripeEnabled() ? "Le paiement en ligne est ouvert." : "Paiement bientôt disponible."}</p>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold tracking-tight">Messages</h3>
        <Link href={`/mariage/${weddingId}/messages?avec=${vendorId}`} className="mt-3 inline-flex min-h-11 items-center text-sm underline">
          Ouvrir la conversation
        </Link>
      </Card>
      {showPhotos || showGuests ? (
        <Card>
          <h3 className="mb-4 text-lg font-semibold tracking-tight">{showPhotos ? "Photos de groupe" : "Invités, tables et régimes"}</h3>
          <PracticalBoard
            weddingId={weddingId}
            practical={null}
            groups={sheet.groups}
            guests={sheet.guests}
            canEditDetails={false}
            showDetails={false}
            showPhotos={showPhotos}
            showGuests={showGuests}
            canEditPhotos={couple && showPhotos}
            canEditGuests={couple && showGuests}
            photosId={`${vendorId}-photos`}
            guestsId={`${vendorId}-guests`}
          />
        </Card>
      ) : null}
    </section>
  );
}
