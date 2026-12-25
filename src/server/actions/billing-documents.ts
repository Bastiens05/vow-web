"use server";

import { revalidatePath } from "next/cache";
import {
  billingTotals,
  defaultDueOn,
  isOperationNature,
  sirenDigits,
  sirenError,
  type BillingLine,
  type VatRegime,
} from "@/lib/domain/legal-billing";
import { createClient } from "@/lib/supabase/server";
import {
  BILLING_LATER,
  billingUnavailable,
  loadBillingDocument,
  loadBillingIdentity,
  sellerSnapshot,
} from "@/server/billing-documents";
import { requireSession } from "@/server/session";

type WriteError = { code?: string; message?: string } | null;

type Writer = {
  from: (name: string) => {
    upsert: (row: Record<string, unknown>, options?: { onConflict: string }) => Promise<{ error: WriteError }>;
    insert: (row: Record<string, unknown>) => {
      select: (columns: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: WriteError }> };
    };
    update: (row: Record<string, unknown>) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          select: (columns: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: WriteError }> };
        };
      };
    };
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: WriteError }>;
        };
        maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: WriteError }>;
      };
    };
  };
};

async function writer() {
  return (await createClient()) as unknown as Writer;
}

function refresh(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath("/abonnement");
}

export async function saveBillingIdentity(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return { error: "Réservé au prestataire." };
  const siret = String(formData.get("siret") ?? "").replace(/\s/g, "");
  const vatNumber = String(formData.get("vat_number") ?? "").replace(/\s/g, "").toUpperCase();
  const legalName = String(formData.get("legal_name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const vatExempt = String(formData.get("vat_exempt") ?? "") === "1";
  const vatOnDebit = String(formData.get("vat_on_debit") ?? "") === "1";
  if (siret && !/^\d{14}$/.test(siret)) return { error: "Le SIRET doit comporter 14 chiffres." };
  if (vatNumber && !/^FR[0-9A-Z]{2}[0-9]{9}$/.test(vatNumber)) {
    return { error: "Le numéro de TVA intracommunautaire n'est pas au format attendu." };
  }
  if (!vatExempt && !vatNumber) {
    return { error: "Indiquez le n° TVA intracommunautaire, requis en régime assujetti à la TVA." };
  }
  const supabase = await writer();
  const payload = {
    vendor_id: session.vendor.id,
    legal_name: legalName,
    siret,
    legal_address: address,
    vat_exempt: vatExempt,
    vat_number: vatNumber,
    vat_on_debit: vatExempt ? false : vatOnDebit,
    updated_at: new Date().toISOString(),
  };
  const extended = await supabase.from("vendor_billing_identity").upsert(payload, { onConflict: "vendor_id" });
  if (billingUnavailable(extended.error)) {
    const basic = await supabase.from("vendor_billing_identity").upsert(
      {
        vendor_id: session.vendor.id,
        siret,
        legal_address: address,
        vat_exempt: vatExempt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "vendor_id" },
    );
    if (billingUnavailable(basic.error)) return { error: BILLING_LATER };
    if (basic.error) return { error: basic.error.message || "L'identité de facturation n'a pas été enregistrée." };
    revalidatePath("/abonnement");
    return { ok: true };
  }
  if (extended.error) return { error: extended.error.message || "L'identité de facturation n'a pas été enregistrée." };
  const saved = await loadBillingIdentity(session.vendor.id);
  if (saved.extended && (saved.legalName !== legalName || saved.siret !== siret || saved.address !== address || saved.vatExempt !== vatExempt || saved.vatNumber !== vatNumber)) {
    return { error: "Les mentions n'ont pas été relues après l'enregistrement." };
  }
  revalidatePath("/abonnement");
  revalidatePath("/reglages");
  return { ok: true };
}

function readRegime(value: FormDataEntryValue | null): VatRegime {
  return String(value ?? "") === "standard" ? "standard" : "micro";
}

function readLines(formData: FormData, fallback: BillingLine[]): BillingLine[] {
  const labels = formData.getAll("line_label").map((value) => String(value).trim());
  if (labels.length === 0) return fallback;
  return labels.map((label, index) => {
    const qty = Number(String(formData.getAll("line_qty")[index] ?? "1").replace(",", "."));
    const euros = Number(String(formData.getAll("line_price")[index] ?? "0").replace(/\s/g, "").replace(",", "."));
    return {
      label: label || fallback[index]?.label || "Prestation",
      qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
      unit_ht_cents: Number.isFinite(euros) ? Math.round(euros * 100) : fallback[index]?.unit_ht_cents ?? 0,
    };
  });
}

async function depositFor(weddingId: string, vendorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("deposits").select("amount_cents, status").eq("wedding_id", weddingId).eq("vendor_id", vendorId);
  const rows = data ?? [];
  const paid = rows.filter((row) => row.status === "paid").reduce((sum, row) => sum + row.amount_cents, 0);
  if (paid > 0) return paid;
  return rows.reduce((sum, row) => sum + row.amount_cents, 0);
}

export async function createLegalInvoice(formData: FormData): Promise<{ error?: string; ok?: boolean; id?: string }> {
  const session = await requireSession();
  const vendorId = session.vendor?.id;
  if (session.profile.role !== "vendor" || !vendorId) return { error: "Réservé au prestataire." };
  const weddingId = String(formData.get("wedding_id") ?? "");
  const quoteId = String(formData.get("quote_id") ?? "");
  const clientSiren = sirenDigits(String(formData.get("client_siren") ?? ""));
  const sirenProblem = sirenError(clientSiren);
  if (sirenProblem) return { error: sirenProblem };
  const natureRaw = String(formData.get("operation_nature") ?? "Prestation de services");
  const nature = isOperationNature(natureRaw) ? natureRaw : "Prestation de services";
  const regime = readRegime(formData.get("vat_regime"));
  const vatOnDebit = regime === "standard" && String(formData.get("vat_on_debit") ?? "") === "1";
  const supabase = await createClient();
  const quote = await supabase.from("quotes").select("id, title, amount_cents, status, vendor_id, wedding_id").eq("id", quoteId).maybeSingle();
  if (!quote.data || quote.data.vendor_id !== vendorId || quote.data.wedding_id !== weddingId) return { error: "Devis introuvable." };
  if (quote.data.status !== "accepted" && quote.data.status !== "invoiced") {
    return { error: "Le devis doit être accepté avant de créer la facture." };
  }
  const existing = await (await writer())
    .from("billing_documents")
    .select("id, kind, status, quote_id")
    .eq("quote_id", quoteId)
    .eq("kind", "invoice")
    .maybeSingle();
  if (existing.data?.id) {
    return { ok: true, id: String(existing.data.id) };
  }
  const identity = await loadBillingIdentity(vendorId);
  const lines = [{ label: quote.data.title, qty: 1, unit_ht_cents: quote.data.amount_cents }];
  const deposit = await depositFor(weddingId, vendorId);
  const totals = billingTotals({ lines, vatRegime: regime, depositCents: deposit, kind: "invoice" });
  const inserted = await (await writer()).from("billing_documents").insert({
    vendor_id: vendorId,
    wedding_id: weddingId,
    quote_id: quoteId,
    kind: "invoice",
    status: "draft",
    fiscal_year: new Date().getFullYear(),
    client_siren: clientSiren,
    operation_nature: nature,
    vat_regime: regime,
    vat_on_debit: vatOnDebit,
    seller_snapshot: sellerSnapshot(identity, session.vendor?.business_name ?? ""),
    lines,
    ht_cents: totals.ht,
    vat_cents: totals.vat,
    ttc_cents: totals.ttc,
    deposit_cents: deposit,
    due_on: defaultDueOn(),
  }).select("id").maybeSingle();
  if (billingUnavailable(inserted.error)) return { error: BILLING_LATER };
  if (inserted.error || !inserted.data?.id) return { error: inserted.error?.message || "La facture n'a pas été préparée." };
  refresh(weddingId);
  return { ok: true, id: String(inserted.data.id) };
}

export async function updateLegalInvoice(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const session = await requireSession();
  const vendorId = session.vendor?.id;
  if (session.profile.role !== "vendor" || !vendorId) return { error: "Réservé au prestataire." };
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const current = await loadBillingDocument(id);
  if (!current || current.kind !== "invoice" || current.status !== "draft") return { error: "Ce brouillon ne peut plus être modifié." };
  const clientSiren = sirenDigits(String(formData.get("client_siren") ?? ""));
  const sirenProblem = sirenError(clientSiren);
  if (sirenProblem) return { error: sirenProblem };
  const natureRaw = String(formData.get("operation_nature") ?? current.operation_nature);
  const nature = isOperationNature(natureRaw) ? natureRaw : current.operation_nature;
  const regime = readRegime(formData.get("vat_regime"));
  const vatOnDebit = regime === "standard" && String(formData.get("vat_on_debit") ?? "") === "1";
  const dueOn = String(formData.get("due_on") ?? current.due_on ?? defaultDueOn());
  const lines = readLines(formData, current.lines);
  const depositRaw = String(formData.get("deposit_cents") ?? current.deposit_cents);
  const deposit = Math.max(0, Math.round(Number(depositRaw) || 0));
  const totals = billingTotals({ lines, vatRegime: regime, depositCents: deposit, kind: "invoice" });
  const updated = await (await writer())
    .from("billing_documents")
    .update({
      client_siren: clientSiren,
      operation_nature: nature,
      vat_regime: regime,
      vat_on_debit: vatOnDebit,
      lines,
      ht_cents: totals.ht,
      vat_cents: totals.vat,
      ttc_cents: totals.ttc,
      deposit_cents: deposit,
      due_on: dueOn,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "draft")
    .select("id")
    .maybeSingle();
  if (updated.error) return { error: updated.error.message || "Le brouillon n'a pas été enregistré." };
  refresh(weddingId);
  return { ok: true };
}

export async function issueLegalInvoice(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const saved = await updateLegalInvoice(formData);
  if (saved.error) return saved;
  const session = await requireSession();
  const vendorId = session.vendor?.id;
  if (!vendorId) return { error: "Réservé au prestataire." };
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const current = await loadBillingDocument(id);
  if (!current || current.status !== "draft") return { error: "Cette pièce est déjà émise." };
  const sirenProblem = sirenError(current.client_siren);
  if (sirenProblem) return { error: sirenProblem };
  const identity = await loadBillingIdentity(vendorId);
  const issued = await (await writer())
    .from("billing_documents")
    .update({
      status: "issued",
      fiscal_year: new Date().getFullYear(),
      seller_snapshot: sellerSnapshot(identity, session.vendor?.business_name ?? ""),
      issued_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "draft")
    .select("id, number_label, quote_id")
    .maybeSingle();
  if (issued.error) return { error: issued.error.message || "La facture n'a pas été émise." };
  if (current.quote_id) {
    const supabase = await createClient();
    await supabase.from("quotes").update({ status: "invoiced" }).eq("id", current.quote_id);
  }
  refresh(weddingId);
  return { ok: true };
}

export async function createLegalCreditNote(formData: FormData): Promise<{ error?: string; ok?: boolean; id?: string }> {
  const session = await requireSession();
  const vendorId = session.vendor?.id;
  if (session.profile.role !== "vendor" || !vendorId) return { error: "Réservé au prestataire." };
  const sourceId = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const source = await loadBillingDocument(sourceId);
  if (!source || source.kind !== "invoice" || source.status !== "issued") {
    return { error: "L'avoir ne peut être créé qu'à partir d'une facture émise." };
  }
  const existingCredit = await (await writer())
    .from("billing_documents")
    .select("id, number_label")
    .eq("source_id", source.id)
    .eq("kind", "credit_note")
    .maybeSingle();
  if (existingCredit.data?.id) {
    return { error: `Un avoir existe déjà${existingCredit.data.number_label ? ` : ${String(existingCredit.data.number_label)}` : ""}.` };
  }
  const inserted = await (await writer()).from("billing_documents").insert({
    vendor_id: vendorId,
    wedding_id: weddingId,
    quote_id: source.quote_id,
    source_id: source.id,
    kind: "credit_note",
    status: "issued",
    fiscal_year: new Date().getFullYear(),
    client_siren: source.client_siren,
    operation_nature: source.operation_nature,
    vat_regime: source.vat_regime,
    vat_on_debit: source.vat_on_debit,
    seller_snapshot: source.seller_snapshot,
    lines: source.lines,
    ht_cents: source.ht_cents,
    vat_cents: source.vat_cents,
    ttc_cents: source.ttc_cents,
    deposit_cents: source.deposit_cents,
    due_on: null,
    issued_at: new Date().toISOString(),
  }).select("id").maybeSingle();
  if (inserted.error || !inserted.data?.id) return { error: inserted.error?.message || "L'avoir n'a pas été créé." };
  refresh(weddingId);
  return { ok: true, id: String(inserted.data.id) };
}
