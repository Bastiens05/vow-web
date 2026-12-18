import { createClient } from "@/lib/supabase/server";

export const BILLING_LATER = "La facturation légale sera disponible après validation de la mise à jour. Aucune pièce n'est créée.";

type PostgrestError = { code?: string; message?: string } | null;

export function billingUnavailable(error: PostgrestError) {
  if (!error) return false;
  const message = error.message ?? "";
  return error.code === "42P01" || error.code === "42703" || error.code === "PGRST204" || /billing_documents|billing_sequences|legal_name|vat_number|vat_on_debit/.test(message);
}

export type BillingDocumentRow = {
  id: string;
  kind: "invoice" | "credit_note";
  status: "draft" | "issued";
  number_label: string | null;
  vat_regime: "micro" | "standard";
  quote_id: string | null;
};

export type BillingIdentity = {
  legalName: string;
  siret: string;
  address: string;
  vatExempt: boolean;
  vatNumber: string;
  vatOnDebit: boolean;
  extended: boolean;
};

type Query = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          order: (column: string) => Promise<{ data: BillingDocumentRow[] | null; error: PostgrestError }>;
        };
        maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: PostgrestError }>;
      };
    };
  };
};

async function query() {
  return (await createClient()) as unknown as Query;
}

export async function loadBillingIdentity(vendorId: string): Promise<BillingIdentity> {
  const supabase = await query();
  const extended = await supabase
    .from("vendor_billing_identity")
    .select("legal_name, siret, legal_address, vat_exempt, vat_number, vat_on_debit")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (!billingUnavailable(extended.error) && !extended.error) {
    const row = extended.data;
    return {
      legalName: String(row?.legal_name ?? ""),
      siret: String(row?.siret ?? ""),
      address: String(row?.legal_address ?? ""),
      vatExempt: row?.vat_exempt !== false,
      vatNumber: String(row?.vat_number ?? ""),
      vatOnDebit: Boolean(row?.vat_on_debit),
      extended: true,
    };
  }
  const basic = await supabase.from("vendor_billing_identity").select("siret, legal_address, vat_exempt").eq("vendor_id", vendorId).maybeSingle();
  return {
    legalName: "",
    siret: String(basic.data?.siret ?? ""),
    address: String(basic.data?.legal_address ?? ""),
    vatExempt: basic.data?.vat_exempt !== false,
    vatNumber: "",
    vatOnDebit: false,
    extended: false,
  };
}

export async function loadBillingDesk(vendorId: string, weddingId: string): Promise<
  | { ready: false; reason: string }
  | { ready: true; documents: BillingDocumentRow[]; identity: BillingIdentity }
> {
  const supabase = await query();
  const documents = await supabase
    .from("billing_documents")
    .select("id, kind, status, number_label, vat_regime, quote_id")
    .eq("vendor_id", vendorId)
    .eq("wedding_id", weddingId)
    .order("created_at");
  if (billingUnavailable(documents.error)) return { ready: false, reason: BILLING_LATER };
  if (documents.error) return { ready: false, reason: "Les pièces de facturation ne sont pas lisibles pour le moment." };

  const extended = await supabase
    .from("vendor_billing_identity")
    .select("legal_name, siret, legal_address, vat_exempt, vat_number, vat_on_debit")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  const basic = extended.error
    ? await supabase.from("vendor_billing_identity").select("siret, legal_address, vat_exempt").eq("vendor_id", vendorId).maybeSingle()
    : null;
  const row = extended.error ? basic?.data : extended.data;
  return {
    ready: true,
    documents: (documents.data ?? []) as BillingDocumentRow[],
    identity: {
      legalName: row && "legal_name" in row ? String(row.legal_name ?? "") : "",
      siret: String(row?.siret ?? ""),
      address: String(row?.legal_address ?? ""),
      vatExempt: row?.vat_exempt !== false,
      vatNumber: row && "vat_number" in row ? String(row.vat_number ?? "") : "",
      vatOnDebit: Boolean(row && "vat_on_debit" in row && row.vat_on_debit),
      extended: !extended.error,
    },
  };
}
