"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BILLING_LATER, billingUnavailable } from "@/server/billing-documents";
import { requireSession } from "@/server/session";

function sirenDigits(value: string) {
  return value.replace(/\s/g, "");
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
  if (!vatExempt && vatNumber && !/^FR[0-9A-Z]{2}[0-9]{9}$/.test(vatNumber)) return { error: "Le numéro de TVA intracommunautaire n'est pas au format attendu." };
  const supabase = await createClient();
  const table = supabase as unknown as {
    from: (name: string) => {
      upsert: (row: Record<string, unknown>) => Promise<{ error: { code?: string; message?: string } | null }>;
      insert: (row: Record<string, unknown>) => Promise<{ error: { code?: string; message?: string } | null }>;
    };
  };
  const extended = await table.from("vendor_billing_identity").upsert({
    vendor_id: session.vendor.id,
    legal_name: legalName,
    siret,
    legal_address: address,
    vat_exempt: vatExempt,
    vat_number: vatExempt ? "" : vatNumber,
    vat_on_debit: vatExempt ? false : vatOnDebit,
    updated_at: new Date().toISOString(),
  });
  if (billingUnavailable(extended.error)) {
    const basic = await table.from("vendor_billing_identity").upsert({
      vendor_id: session.vendor.id,
      siret,
      legal_address: address,
      vat_exempt: vatExempt,
      updated_at: new Date().toISOString(),
    });
    if (billingUnavailable(basic.error)) return { error: BILLING_LATER };
    if (basic.error) return { error: "L'identité de facturation n'a pas été enregistrée." };
    revalidatePath("/abonnement");
    return { ok: true };
  }
  if (extended.error) return { error: "L'identité de facturation n'a pas été enregistrée." };
  revalidatePath("/abonnement");
  return { ok: true };
}

export async function createLegalInvoice(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const session = await requireSession();
  const vendorId = session.vendor?.id;
  if (session.profile.role !== "vendor" || !vendorId) return { error: "Réservé au prestataire." };
  const weddingId = String(formData.get("wedding_id") ?? "");
  const quoteId = String(formData.get("quote_id") ?? "");
  const clientSiren = sirenDigits(String(formData.get("client_siren") ?? ""));
  if (clientSiren && !/^\d{9}$/.test(clientSiren)) return { error: "Le SIREN doit comporter exactement 9 chiffres." };
  const supabase = await createClient();
  const quote = await supabase.from("quotes").select("id, title, amount_cents, status, vendor_id, wedding_id").eq("id", quoteId).maybeSingle();
  if (!quote.data || quote.data.vendor_id !== vendorId || quote.data.wedding_id !== weddingId) return { error: "Devis introuvable." };
  const inserted = await (supabase as unknown as {
    from: (name: string) => { insert: (row: Record<string, unknown>) => Promise<{ error: { code?: string; message?: string } | null }> };
  }).from("billing_documents").insert({
    vendor_id: vendorId,
    wedding_id: weddingId,
    quote_id: quoteId,
    kind: "invoice",
    status: "draft",
    fiscal_year: new Date().getFullYear(),
    client_siren: clientSiren,
    operation_nature: "Prestation de services",
    vat_regime: "micro",
    lines: [{ label: quote.data.title, qty: 1, unit_ht_cents: quote.data.amount_cents }],
    ht_cents: quote.data.amount_cents,
    vat_cents: 0,
    ttc_cents: quote.data.amount_cents,
  });
  if (billingUnavailable(inserted.error)) return { error: BILLING_LATER };
  if (inserted.error) return { error: "La facture n'a pas été préparée." };
  revalidatePath(`/mariage/${weddingId}/devis`);
  return { ok: true };
}
