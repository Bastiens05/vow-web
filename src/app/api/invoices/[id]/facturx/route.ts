import { NextResponse } from "next/server";
import { facturxXml } from "@/lib/domain/facturx";
import { documentNumber } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";
import { loadInvoiceAssignments } from "@/server/copyright-assignment";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (!session.vendor) return new NextResponse("Réservé au prestataire", { status: 403 });
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: invoice } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!invoice || invoice.vendor_id !== session.vendor.id) return new NextResponse("Introuvable", { status: 404 });
  const kind = /avoir/i.test(invoice.title) || invoice.amount_cents < 0 ? "avoir" : /acompte/i.test(invoice.title) ? "acompte" : "facture";
  const year = new Date(invoice.created_at).getFullYear();
  const assignments = await loadInvoiceAssignments(invoice.id, invoice.quote_id);
  const xml = facturxXml({
    numberLabel: documentNumber(kind === "avoir" ? "A" : "F", year, invoice.number),
    issuedOn: invoice.created_at.slice(0, 10),
    sellerName: invoice.seller_name || session.vendor.business_name,
    sellerSiret: invoice.seller_siret,
    clientName: invoice.client_name,
    title: invoice.title,
    amountCents: invoice.amount_cents,
    vatExempt: invoice.vat_exempt,
    kind,
    linkedInvoice: invoice.quote_id,
    assignmentNote: assignments.map((row) => row.clause_text).join(" ") || null,
  });
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="factur-x-${invoice.number}.xml"`,
    },
  });
}
