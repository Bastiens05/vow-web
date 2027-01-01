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
