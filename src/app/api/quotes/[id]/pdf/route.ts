import { NextResponse } from "next/server";
import { renderBillingPdf } from "@/lib/domain/billing-pdf";
import { coupleFullNames, formatLongDate } from "@/lib/domain/format";
import { documentNumber } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { loadBillingIdentity, sellerSnapshot } from "@/server/billing-documents";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", id).maybeSingle();
  if (!quote) return new NextResponse("Introuvable", { status: 404 });
  const year = new Date(quote.created_at).getFullYear();
  const [{ data: wedding }, { data: vendor }, identity, { data: deposits }] = await Promise.all([
    supabase
      .from("weddings")
      .select("partner_one_name, partner_one_last_name, partner_two_name, partner_two_last_name, wedding_date, venue_name, venue_city")
      .eq("id", quote.wedding_id)
      .maybeSingle(),
    supabase.from("vendor_profiles").select("id, business_name").eq("id", quote.vendor_id).maybeSingle(),
    loadBillingIdentity(quote.vendor_id),
    supabase.from("deposits").select("amount_cents").eq("wedding_id", quote.wedding_id).eq("vendor_id", quote.vendor_id),
  ]);
  const depositCents = (deposits ?? []).reduce((sum, row) => sum + Math.max(0, row.amount_cents), 0);
  const names = wedding
    ? coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name)
    : "";
  const issued = quote.created_at.slice(0, 10);
  const valid = new Date(`${issued}T00:00:00Z`);
  valid.setUTCDate(valid.getUTCDate() + 30);
  const seller = sellerSnapshot(identity, vendor?.business_name ?? "");
  const pdf = renderBillingPdf({
    kind: "quote",
    numberLabel: documentNumber("D", year, quote.number),
    issuedOn: formatLongDate(issued),
    serviceOn: wedding?.wedding_date ?? null,
    validUntil: valid.toISOString().slice(0, 10),
    seller: { ...seller, vatExempt: identity.vatExempt },
    clientName: names,
    servicePlace: [wedding?.venue_name, wedding?.venue_city].filter(Boolean).join(" · "),
    vatRegime: identity.vatExempt ? "micro" : "standard",
    lines: [{ label: quote.title, qty: 1, unit_ht_cents: quote.amount_cents }],
    depositCents,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="devis-${quote.number}.pdf"`,
    },
  });
}
