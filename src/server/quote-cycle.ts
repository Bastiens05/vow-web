import { createHash } from "node:crypto";
import {
  DEFAULT_CONTRACT_BODY,
  formatPrestations,
  mergeContractTemplate,
} from "@/lib/domain/contract-merge";
import { buildContractPdf } from "@/lib/domain/contract-pdf";
import { formatEuros } from "@/lib/domain/money";
import {
  defaultQuoteSchedule,
  depositCentsFromQuote,
  legacyQuoteLine,
  lineDiscountCents,
  lineNetCents,
  linesOrLegacy,
  quoteTotals,
  validityDate,
  type QuoteDiscount,
  type QuoteLineInput,
} from "@/lib/domain/quote-lines";
import { coupleFullNames, formatLongDate, weddingTitle } from "@/lib/domain/format";
import { contractAnnexes, copyrightAssignmentQuoteLine, fillWithdrawalPlaceholders, IMAGE_RIGHTS_CLAUSE, withContractRights } from "@/lib/domain/quote-legal";
import { vatMentionForRegime } from "@/lib/domain/quote-lines";
import { parseDocumentSettings } from "@/lib/domain/document-settings";
import { publicPostalAddress } from "@/server/legal-address";
import { CANCELLATION_CLAUSE, WITHDRAWAL_NOTICE } from "@/lib/domain/quote-legal-copy";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

export function relationMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

type QuoteLineReader = {
  from: (table: "quote_lines") => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        order: (column: string) => PromiseLike<{
          data: Array<{
            id: string;
            kind: string;
            title: string;
            description: string;
            quantity: number;
            unit_price_cents: number;
            discount_percent: number;
            discount_cents: number | null;
            optional: boolean;
            selected: boolean;
            catalog_item_id: string | null;
          }> | null;
          error: { message?: string } | null;
        }>;
      };
    };
  };
};

async function loadQuoteLinesWith(supabase: QuoteLineReader, quoteId: string): Promise<QuoteLineInput[]> {
  const { data, error } = await supabase
    .from("quote_lines")
    .select("id, kind, title, description, quantity, unit_price_cents, discount_percent, discount_cents, optional, selected, catalog_item_id, sort_order")
    .eq("quote_id", quoteId)
    .order("sort_order");
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    kind: row.kind as QuoteLineInput["kind"],
    title: row.title,
    description: row.description,
    quantity: Number(row.quantity),
    unitPriceCents: row.unit_price_cents,
    discountPercent: Number(row.discount_percent),
    discountCents: Number(row.discount_cents ?? 0),
    optional: row.optional,
    selected: row.selected,
    catalogItemId: row.catalog_item_id,
  }));
}

export async function loadQuoteLines(quoteId: string): Promise<QuoteLineInput[]> {
  const supabase = await createClient();
  return loadQuoteLinesWith(supabase as unknown as QuoteLineReader, quoteId);
}

export async function replaceQuoteLines(quoteId: string, lines: QuoteLineInput[]): Promise<string | null> {
  const supabase = await createClient();
  const removed = await supabase.from("quote_lines").delete().eq("quote_id", quoteId);
  if (removed.error) return removed.error.message;
  if (lines.length === 0) return null;
  const inserted = await supabase.from("quote_lines").insert(
    lines.map((line, index) => ({
      quote_id: quoteId,
      catalog_item_id: line.catalogItemId || null,
      kind: line.kind,
      title: line.title,
      description: line.description,
      quantity: line.quantity,
      unit_price_cents: line.unitPriceCents,
      discount_percent: line.discountPercent,
      discount_cents: line.discountCents ?? 0,
      optional: line.optional || line.kind === "option",
      selected: line.kind === "option" ? false : line.selected,
      sort_order: index,
    })),
  );
  return inserted.error?.message ?? null;
}

export async function syncQuoteAmount(quoteId: string, fallbackCents: number): Promise<number> {
  const lines = await loadQuoteLines(quoteId);
  const total = lines.length ? quoteTotals(lines).totalCents : fallbackCents;
  const supabase = await createClient();
  await supabase.from("quotes").update({ amount_cents: total }).eq("id", quoteId);
  return total;
}

export async function writeQuoteSchedule(input: {
  quoteId: string;
  totalCents: number;
  depositKind: "percent" | "amount";
  depositValue: number;
  weddingDate: string | null;
  issuedOn: string;
}): Promise<void> {
  const supabase = await createClient();
  await supabase.from("payment_installments").delete().eq("quote_id", input.quoteId);
  const schedule = defaultQuoteSchedule(input);
  await supabase.from("payment_installments").insert(
    schedule.map((item) => ({
      quote_id: input.quoteId,
      due_on: item.dueOn,
      amount_cents: item.amountCents,
      label: item.label,
      kind: item.kind,
    })),
  );
}

export async function ensureLegacyLine(quoteId: string, title: string, amountCents: number): Promise<void> {
  const lines = await loadQuoteLines(quoteId);
  if (lines.length > 0) return;
  await replaceQuoteLines(quoteId, [legacyQuoteLine(title, amountCents)]);
}

export async function generateContractDraft(quoteId: string): Promise<string | null> {
  const session = await createClient();
  const ensured = await session.rpc("create_contract_draft_on_accept", { p_quote_id: quoteId });
  const admin = serviceClient();
  const reader = admin ?? session;
  const { data: quote } = await reader.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote) return ensured.data ?? null;
  const existing = await reader.from("wedding_contracts").select("id, status, body").eq("quote_id", quoteId).maybeSingle();
  const contractId = existing.data?.id ?? ensured.data ?? null;
  if (!admin) return contractId;
  if (existing.data && existing.data.status !== "draft") return existing.data.id;
  const [{ data: wedding }, { data: vendor }, { data: template }, lines] = await Promise.all([
    admin
      .from("weddings")
      .select("partner_one_name, partner_one_last_name, partner_two_name, partner_two_last_name, wedding_date, venue_name, venue_city")
      .eq("id", quote.wedding_id)
      .maybeSingle(),
    admin.from("vendor_profiles").select("business_name, user_id, city, contact_email, category").eq("id", quote.vendor_id).maybeSingle(),
    admin.from("vendor_contract_templates").select("title, body").eq("vendor_id", quote.vendor_id).maybeSingle(),
    loadQuoteLinesWith(admin as unknown as QuoteLineReader, quoteId),
  ]);
  const [{ data: identity }, { data: settingsRow }] = await Promise.all([
    admin.from("vendor_billing_identity").select("legal_address, vat_exempt").eq("vendor_id", quote.vendor_id).maybeSingle(),
    admin.from("vendor_document_templates").select("note").eq("vendor_id", quote.vendor_id).eq("title", "__ringlink_documents__").maybeSingle(),
  ]);
  const settings = parseDocumentSettings(settingsRow?.note);
  const vatExempt = settingsRow?.note ? settings.vatFranchise : identity?.vat_exempt !== false;
  const vat = vatMentionForRegime({
    vatExempt,
    vatRate: vatExempt ? 0 : 20,
    mention: settings.vatMention,
  });
  const vendorAddress = publicPostalAddress(identity?.legal_address || vendor?.city || "");
  const couple =
    (wedding &&
      (coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name) ||
        weddingTitle(wedding.partner_one_name, wedding.partner_two_name))) ||
    "Couple";
  const sourceLines = linesOrLegacy(lines, quote.title, quote.amount_cents);
  const totals = quoteTotals(sourceLines, {
    kind: quote.discount_kind === "amount" ? "amount" : "percent",
    value: quote.discount_value ?? 0,
  });
  const totalCents = lines.length ? totals.totalCents : quote.amount_cents;
  const deposit = depositCentsFromQuote({
    totalCents,
    depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
    depositValue: quote.deposit_value ?? 30,
  });
  const body = mergeContractTemplate(template?.body?.trim() || DEFAULT_CONTRACT_BODY, {
    couple,
    date: wedding?.wedding_date ? formatLongDate(wedding.wedding_date) : "Date à fixer",
    lieu: [wedding?.venue_name, wedding?.venue_city].filter(Boolean).join(", ") || "Lieu à confirmer",
    prestations: formatPrestations(
      sourceLines.map((line) => ({
        title: line.title,
        quantity: line.quantity,
        unitPriceLabel: formatEuros(line.unitPriceCents),
        lineTotalLabel: formatEuros(lineNetCents(line)),
        discountLabel: lineDiscountCents(line) > 0 ? `Remise −${formatEuros(lineDiscountCents(line))}` : undefined,
        selected: line.selected,
        optional: line.optional || line.kind === "option",
      })),
    ),
    montant: `${formatEuros(totalCents)}\nRemise totale : ${formatEuros(lines.length ? totals.discountCents : 0)}`,
    acompte: formatEuros(deposit),
    solde: formatEuros(Math.max(0, totalCents - deposit)),
    prestataire: vendor?.business_name || "Prestataire",
    devis: String(quote.number),
    annulation: CANCELLATION_CLAUSE,
    retractation: WITHDRAWAL_NOTICE,
  });
  const cession =
    vendor?.category === "photographer"
      ? copyrightAssignmentQuoteLine({ weddingDate: "", quoteLabel: String(quote.number) })
      : null;
  const rights = cession
    ? `\n\n${cession.title}\n${cession.detail}\n\nDroit à l'image et droits d'usage\n${IMAGE_RIGHTS_CLAUSE}`
    : `\n\nDroit à l'image et droits d'usage\n${IMAGE_RIGHTS_CLAUSE}`;
  const fullBody = `${body}${rights}\n\n${vat}\n\n${contractAnnexes({
    name: vendor?.business_name,
    address: vendorAddress,
    email: vendor?.contact_email,
  })}`.slice(0, 20000);
  const title = template?.title || "Contrat de prestation";
  if (contractId) {
    await admin.from("wedding_contracts").update({ title, body: fullBody, updated_at: new Date().toISOString() }).eq("id", contractId).eq("status", "draft");
    return contractId;
  }
  const inserted = await admin
    .from("wedding_contracts")
    .insert({
      wedding_id: quote.wedding_id,
      vendor_id: quote.vendor_id,
      quote_id: quote.id,
      title,
      body: fullBody,
      status: "draft",
    })
    .select("id")
    .maybeSingle();
  return inserted.data?.id ?? null;
}

export async function contractPdfBytes(contractId: string): Promise<{ bytes: Uint8Array; sha256: string; fileName: string } | null> {
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract) return null;
  const reader = serviceClient() ?? supabase;
  const [{ data: vendor }, { data: identity }] = await Promise.all([
    reader.from("vendor_profiles").select("business_name, city, contact_email, category").eq("id", contract.vendor_id).maybeSingle(),
    reader.from("vendor_billing_identity").select("legal_address").eq("vendor_id", contract.vendor_id).maybeSingle(),
  ]);
  const bytes = await buildContractPdf({
    brand: vendor?.business_name || "Prestataire",
    title: contract.title,
    body: fillWithdrawalPlaceholders(withContractRights(contract.body, vendor?.category === "photographer"), {
      name: vendor?.business_name,
      address: publicPostalAddress(identity?.legal_address || vendor?.city || ""),
      email: vendor?.contact_email,
    }),
    footer: "Signature électronique simple (eIDAS SES) · Ringlink",
  });
  return {
    bytes,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    fileName: `contrat-${contract.id.slice(0, 8)}.pdf`,
  };
}

export function defaultValidUntil(createdAt: string): string {
  return validityDate(createdAt, 31);
}

export function quoteDiscountFromRow(quote: { discount_kind?: string | null; discount_value?: number | null }): QuoteDiscount {
  return {
    kind: quote.discount_kind === "amount" ? "amount" : "percent",
    value: quote.discount_value ?? 0,
  };
}

