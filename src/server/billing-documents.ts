import {
  billingTotals,
  isOperationNature,
  type BillingKind,
  type BillingLine,
  type BillingStatus,
  type SellerSnapshot,
  type VatRegime,
} from "@/lib/domain/legal-billing";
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
  kind: BillingKind;
  status: BillingStatus;
  number_label: string | null;
  vat_regime: VatRegime;
  wedding_id: string;
  quote_id: string | null;
  source_id: string | null;
  client_siren: string;
  operation_nature: string;
  vat_on_debit: boolean;
  seller_snapshot: SellerSnapshot | Record<string, unknown>;
  lines: BillingLine[];
  ht_cents: number;
  vat_cents: number;
  ttc_cents: number;
  deposit_cents: number;
  due_on: string | null;
  issued_at: string | null;
  created_at: string;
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
      eq: (column: string, value: string) => QueryEq;
    };
  };
};

type QueryEq = {
  eq: (column: string, value: string) => QueryEq;
  order: (column: string) => Promise<{ data: Record<string, unknown>[] | null; error: PostgrestError }>;
  maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: PostgrestError }>;
};

async function query() {
  return (await createClient()) as unknown as Query;
}

function asLines(value: unknown): BillingLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const label = String(row.label ?? "").trim();
    const qty = Number(row.qty ?? 1);
    const unit = Number(row.unit_ht_cents ?? row.unitHtCents ?? 0);
    if (!label) return [];
    return [{ label, qty: Number.isFinite(qty) ? qty : 1, unit_ht_cents: Number.isFinite(unit) ? Math.round(unit) : 0 }];
  });
}

export function parseBillingDocument(row: Record<string, unknown>): BillingDocumentRow {
  return {
    id: String(row.id ?? ""),
    kind: row.kind === "credit_note" ? "credit_note" : "invoice",
    status: row.status === "issued" ? "issued" : "draft",
    number_label: row.number_label ? String(row.number_label) : null,
    vat_regime: row.vat_regime === "standard" ? "standard" : "micro",
    wedding_id: String(row.wedding_id ?? ""),
    quote_id: row.quote_id ? String(row.quote_id) : null,
    source_id: row.source_id ? String(row.source_id) : null,
    client_siren: String(row.client_siren ?? ""),
    operation_nature: isOperationNature(String(row.operation_nature ?? "")) ? String(row.operation_nature) : "Prestation de services",
    vat_on_debit: Boolean(row.vat_on_debit),
    seller_snapshot: (row.seller_snapshot && typeof row.seller_snapshot === "object" ? row.seller_snapshot : {}) as SellerSnapshot,
    lines: asLines(row.lines),
    ht_cents: Number(row.ht_cents ?? 0),
    vat_cents: Number(row.vat_cents ?? 0),
    ttc_cents: Number(row.ttc_cents ?? 0),
    deposit_cents: Number(row.deposit_cents ?? 0),
    due_on: row.due_on ? String(row.due_on) : null,
    issued_at: row.issued_at ? String(row.issued_at) : null,
    created_at: String(row.created_at ?? ""),
  };
}

export function identityFromRow(row: Record<string, unknown> | null, extended: boolean): BillingIdentity {
  return {
    legalName: String(row?.legal_name ?? ""),
    siret: String(row?.siret ?? ""),
    address: String(row?.legal_address ?? ""),
    vatExempt: row?.vat_exempt !== false,
    vatNumber: String(row?.vat_number ?? ""),
    vatOnDebit: Boolean(row?.vat_on_debit),
    extended,
  };
}

export function sellerSnapshot(identity: BillingIdentity, fallbackName: string): SellerSnapshot {
  return {
    legalName: identity.legalName || fallbackName,
    siret: identity.siret,
    address: identity.address,
    vatExempt: identity.vatExempt,
    vatNumber: identity.vatNumber,
    vatOnDebit: identity.vatOnDebit,
  };
}

export function snapshotFromUnknown(value: unknown, fallback: SellerSnapshot): SellerSnapshot {
  if (!value || typeof value !== "object") return fallback;
  const row = value as Record<string, unknown>;
  return {
    legalName: String(row.legalName ?? row.legal_name ?? fallback.legalName),
    siret: String(row.siret ?? fallback.siret),
    address: String(row.address ?? row.legal_address ?? fallback.address),
    vatExempt: row.vatExempt !== undefined ? Boolean(row.vatExempt) : fallback.vatExempt,
    vatNumber: String(row.vatNumber ?? row.vat_number ?? fallback.vatNumber),
    vatOnDebit: row.vatOnDebit !== undefined ? Boolean(row.vatOnDebit) : fallback.vatOnDebit,
  };
}

export async function loadBillingIdentity(vendorId: string): Promise<BillingIdentity> {
  const supabase = await query();
  const extended = await supabase
    .from("vendor_billing_identity")
    .select("legal_name, siret, legal_address, vat_exempt, vat_number, vat_on_debit")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (!billingUnavailable(extended.error) && !extended.error) {
    return identityFromRow(extended.data, true);
  }
  const basic = await supabase.from("vendor_billing_identity").select("siret, legal_address, vat_exempt").eq("vendor_id", vendorId).maybeSingle();
  return identityFromRow(basic.data, false);
}

const DOCUMENT_COLUMNS =
  "id, wedding_id, kind, status, number_label, vat_regime, quote_id, source_id, client_siren, operation_nature, vat_on_debit, seller_snapshot, lines, ht_cents, vat_cents, ttc_cents, deposit_cents, due_on, issued_at, created_at";

export async function loadBillingDesk(vendorId: string, weddingId: string): Promise<
  | { ready: false; reason: string }
  | { ready: true; documents: BillingDocumentRow[]; identity: BillingIdentity }
> {
  const supabase = await query();
  const documents = await supabase
    .from("billing_documents")
    .select(DOCUMENT_COLUMNS)
    .eq("vendor_id", vendorId)
    .eq("wedding_id", weddingId)
    .order("created_at");
  if (billingUnavailable(documents.error)) return { ready: false, reason: BILLING_LATER };
  if (documents.error) return { ready: false, reason: "Les pièces de facturation ne sont pas lisibles pour le moment." };

  const identity = await loadBillingIdentity(vendorId);
  return {
    ready: true,
    documents: (documents.data ?? []).map(parseBillingDocument),
    identity,
  };
}

export async function loadWeddingBillingDocuments(weddingId: string): Promise<BillingDocumentRow[]> {
  const supabase = await query();
  const documents = await supabase.from("billing_documents").select(DOCUMENT_COLUMNS).eq("wedding_id", weddingId).order("created_at");
  if (documents.error) return [];
  return (documents.data ?? []).map(parseBillingDocument);
}

export async function loadBillingDocument(id: string): Promise<BillingDocumentRow | null> {
  const supabase = await query();
  const document = await supabase.from("billing_documents").select(DOCUMENT_COLUMNS).eq("id", id).maybeSingle();
  if (document.error || !document.data) return null;
  return parseBillingDocument(document.data);
}

export function totalsFor(document: BillingDocumentRow) {
  return billingTotals({
    lines: document.lines,
    vatRegime: document.vat_regime,
    depositCents: document.deposit_cents,
    kind: document.kind,
  });
}
