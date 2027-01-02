import {
  assignmentClause,
  assignmentVatRate,
  type CopyrightAssignment,
} from "@/lib/domain/copyright-assignment";
import { createClient } from "@/lib/supabase/server";

export async function saveQuoteAssignment(input: {
  vendorId: string;
  weddingId: string;
  quoteId: string;
  assignment: CopyrightAssignment;
  weddingLabel: string;
}) {
  const supabase = await createClient();
  const clause = assignmentClause(input.assignment, input.weddingLabel);
  await supabase.from("copyright_assignments" as never).insert({
    vendor_id: input.vendorId,
    wedding_id: input.weddingId,
    quote_id: input.quoteId,
    usage: input.assignment.usage,
    payload: input.assignment,
    clause_text: clause,
    vat_exempt: input.assignment.vatExempt,
    vat_rate: assignmentVatRate(input.assignment),
    amount_cents: input.assignment.priceMode === "separate" ? input.assignment.amountCents : 0,
    price_mode: input.assignment.priceMode,
  } as never);
}

export async function loadQuoteAssignments(quoteId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("copyright_assignments" as never)
    .select("id, usage, payload, clause_text, vat_exempt, vat_rate, amount_cents, price_mode, accepted_at")
    .eq("quote_id", quoteId);
  return (data ?? []) as {
    id: string;
    usage: string;
    payload: CopyrightAssignment;
    clause_text: string;
    vat_exempt: boolean;
    vat_rate: number;
    amount_cents: number;
    price_mode: string;
    accepted_at: string | null;
  }[];
}

export async function loadInvoiceAssignments(invoiceId: string, quoteId: string | null) {
  const supabase = await createClient();
  if (invoiceId) {
    const frozen = await supabase
      .from("copyright_assignments" as never)
      .select("id, usage, payload, clause_text, vat_exempt, vat_rate, amount_cents, price_mode, accepted_at")
      .eq("invoice_id", invoiceId);
    if (!frozen.error && Array.isArray(frozen.data) && frozen.data.length > 0) {
      return frozen.data as Awaited<ReturnType<typeof loadQuoteAssignments>>;
    }
  }
  if (!quoteId) return [];
  return loadQuoteAssignments(quoteId);
}

export async function freezeAssignmentsOnInvoice(quoteId: string, invoiceId: string) {
  const supabase = await createClient();
  await supabase
    .from("copyright_assignments" as never)
    .update({ invoice_id: invoiceId, frozen_at: new Date().toISOString() } as never)
    .eq("quote_id", quoteId)
    .is("invoice_id", null);
}

export async function acceptQuoteAssignments(quoteId: string, userId: string) {
  const supabase = await createClient();
  await supabase
    .from("copyright_assignments" as never)
    .update({ accepted_at: new Date().toISOString(), accepted_by: userId } as never)
    .eq("quote_id", quoteId)
    .is("accepted_at", null);
}
