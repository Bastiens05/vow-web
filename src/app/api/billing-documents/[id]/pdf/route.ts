import { NextResponse } from "next/server";
import { coupleFullNames, formatLongDate } from "@/lib/domain/format";
import { renderBillingPdf } from "@/lib/domain/billing-pdf";
import { type SellerSnapshot } from "@/lib/domain/legal-billing";
import { createClient } from "@/lib/supabase/server";
import { loadBillingDocument, loadBillingIdentity, sellerSnapshot, snapshotFromUnknown } from "@/server/billing-documents";
import { getSession } from "@/server/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getSession();
  if (!session) return new NextResponse("Introuvable", { status: 404 });
  const document = await loadBillingDocument(id);
  if (!document) return new NextResponse("Introuvable", { status: 404 });
  const supabase = await createClient();
  const [{ data: wedding }, { data: vendor }] = await Promise.all([
    supabase
      .from("weddings")
      .select("partner_one_name, partner_one_last_name, partner_two_name, partner_two_last_name")
      .eq("id", document.wedding_id)
      .maybeSingle(),
    supabase.from("vendor_profiles").select("id, business_name, user_id").eq("user_id", session.userId).maybeSingle(),
  ]);
  const vendorId = vendor?.id;
  const identity = vendorId ? await loadBillingIdentity(vendorId) : null;
  const fallback = sellerSnapshot(
    identity ?? { legalName: "", siret: "", address: "", vatExempt: true, vatNumber: "", vatOnDebit: false, extended: false },
    vendor?.business_name ?? "",
  );
  const seller = snapshotFromUnknown(document.seller_snapshot, fallback) as SellerSnapshot;
  if (document.vat_regime === "standard" && !seller.vatNumber && fallback.vatNumber) seller.vatNumber = fallback.vatNumber;
  const names = wedding
    ? coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name)
    : "";
  let reference: string | null = null;
  if (document.source_id) {
    const source = await loadBillingDocument(document.source_id);
    reference = source?.number_label ?? null;
  }
  const issuedOn = document.issued_at ? formatLongDate(document.issued_at.slice(0, 10)) : formatLongDate(document.created_at.slice(0, 10));
  const { data: weddingPlace } = await supabase
    .from("weddings")
    .select("wedding_date, venue_name, venue_city")
    .eq("id", document.wedding_id)
    .maybeSingle();
  const pdf = renderBillingPdf({
    kind: document.kind,
    numberLabel: document.number_label ?? "Brouillon",
    issuedOn,
    serviceOn: weddingPlace?.wedding_date ?? null,
    dueOn: document.kind === "credit_note" ? null : document.due_on,
    seller,
    clientName: names,
    servicePlace: [weddingPlace?.venue_name, weddingPlace?.venue_city].filter(Boolean).join(" · "),
    vatRegime: document.vat_regime,
    lines: document.lines,
    depositCents: document.deposit_cents,
    reference,
  });
  const filename = `${document.number_label ?? "brouillon"}.pdf`;
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
