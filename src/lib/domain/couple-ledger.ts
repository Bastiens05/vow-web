export type LedgerInvoice = {
  id: string;
  vendor_id: string;
  title: string;
  amount_cents: number;
  status: string;
  seller_name?: string | null;
};

export type LedgerDeposit = {
  id: string;
  vendor_id: string;
  amount_cents: number;
  status: string;
};

export type LedgerPayment = {
  invoice_id: string;
  amount_cents: number;
};

export function isAcompteInvoice(invoice: { title: string; amount_cents: number }): boolean {
  return invoice.amount_cents > 0 && /acompte/i.test(invoice.title);
}

export function invoicePaidCents(invoice: { id: string; amount_cents: number; status: string }, payments: readonly LedgerPayment[]): number {
  const paid = payments.filter((payment) => payment.invoice_id === invoice.id).reduce((sum, payment) => sum + payment.amount_cents, 0);
  if (invoice.status === "paid") return Math.max(invoice.amount_cents, paid);
  return Math.max(0, paid);
}

export function invoiceLooksPaid(invoice: { id: string; amount_cents: number; status: string }, payments: readonly LedgerPayment[]): boolean {
  return invoice.status === "paid" || invoicePaidCents(invoice, payments) >= invoice.amount_cents;
}

export type VendorPaymentProgress = "none" | "partial" | "paid";

/** Payé seulement quand le total est couvert. Un acompte seul reste partiel. */
export function vendorPaymentProgress(paidCents: number, totalCents: number): VendorPaymentProgress {
  if (paidCents <= 0) return "none";
  if (totalCents > 0 && paidCents < totalCents) return "partial";
  return "paid";
}

export function coupleBudgetPaymentLabel(input: {
  paidCents: number;
  totalCents: number;
  markedPaid: boolean;
}): "Payé" | "Acompte payé" | "Reste" {
  const progress = vendorPaymentProgress(input.paidCents, input.totalCents);
  if (progress === "partial") return "Acompte payé";
  if (progress === "paid" || (input.markedPaid && input.paidCents <= 0)) return "Payé";
  return "Reste";
}

export function photographerFilePaymentSummary(input: {
  paidCents: number;
  totalCents: number;
  hasUnpaidInvoice: boolean;
}): string {
  const progress = vendorPaymentProgress(input.paidCents, input.totalCents);
  if (progress === "paid") return "Facture payée.";
  if (progress === "partial") return "Acompte payé.";
  if (input.hasUnpaidInvoice) return "Facture en attente de paiement.";
  return "Aucun paiement reçu pour l'instant.";
}

export function weddingLedgerPaidCents(
  invoices: readonly { id: string; amount_cents: number; status: string; title: string }[],
  payments: readonly LedgerPayment[],
): number {
  return invoices
    .filter((invoice) => invoice.amount_cents > 0 && !/avoir/i.test(invoice.title))
    .reduce((sum, invoice) => sum + invoicePaidCents(invoice, payments), 0);
}

export function weddingLedgerTotalCents(
  quotes: readonly { status: string; amount_cents: number }[],
  invoices: readonly { amount_cents: number; title: string }[],
): number {
  const billed = quotes.filter((quote) => quote.status === "accepted" || quote.status === "signed" || quote.status === "invoiced");
  if (billed.length > 0) return billed.reduce((sum, quote) => sum + quote.amount_cents, 0);
  const factures = invoices.filter((invoice) => invoice.amount_cents > 0 && !/avoir|acompte/i.test(invoice.title));
  if (factures.length > 0) return factures.reduce((sum, invoice) => sum + invoice.amount_cents, 0);
  return invoices
    .filter((invoice) => invoice.amount_cents > 0 && !/avoir/i.test(invoice.title))
    .reduce((sum, invoice) => sum + invoice.amount_cents, 0);
}

/** Relie une facture au prestataire même si la vitrine n'est pas lisible par le couple. */
export function vendorUserIdForLedger(input: {
  vendorProfileId: string;
  sellerName?: string | null;
  profiles: readonly { id: string; user_id: string }[];
  vendors: readonly { user_id: string; business_name: string | null }[];
}): string | null {
  const fromProfile = input.profiles.find((profile) => profile.id === input.vendorProfileId)?.user_id;
  if (fromProfile) return fromProfile;
  if (input.vendors.length === 1) return input.vendors[0]?.user_id ?? null;
  const seller = (input.sellerName ?? "").trim().toLowerCase();
  if (seller) {
    const match = input.vendors.find((vendor) => {
      const name = (vendor.business_name ?? "").trim().toLowerCase();
      return Boolean(name) && (seller.includes(name) || name.includes(seller));
    });
    if (match) return match.user_id;
  }
  return null;
}

export function ledgerRowsForVendor<T extends { vendor_id: string; seller_name?: string | null }>(
  rows: readonly T[],
  input: {
    vendorProfileId: string | null;
    businessName: string | null;
    vendorCount: number;
  },
): T[] {
  if (input.vendorProfileId) return rows.filter((row) => row.vendor_id === input.vendorProfileId);
  if (input.vendorCount <= 1) return [...rows];
  const name = (input.businessName ?? "").trim().toLowerCase();
  if (!name) return [...rows];
  return rows.filter((row) => {
    const seller = (row.seller_name ?? "").trim().toLowerCase();
    return !seller || seller.includes(name) || name.includes(seller);
  });
}
