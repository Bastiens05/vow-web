import { depositCents } from "@/lib/domain/document-pdf";
import { quoteAcceptedForBilling } from "@/lib/domain/quotes";

export type WeddingPaymentQuote = { status: string; amount_cents: number };
export type WeddingPayment = { kind?: string | null; amount_cents: number };
export type WeddingPaymentInvoice = { title: string; amount_cents: number; status: string; due_on: string | null };
export type WeddingPaymentDeposit = { amount_cents: number; status: string; due_on: string | null };

export type WeddingPaymentSummary = {
  totalCents: number;
  paidCents: number;
  depositAmountCents: number;
  depositPaid: boolean;
  remainingCents: number;
  balanceDueOn: string | null;
};

function quoteTotalCents(quotes: readonly WeddingPaymentQuote[]): number {
  const accepted = quotes.filter((quote) => quoteAcceptedForBilling(quote.status));
  if (accepted.length > 0) return accepted.reduce((sum, quote) => sum + quote.amount_cents, 0);
  return quotes.filter((quote) => quote.status === "sent").reduce((sum, quote) => sum + quote.amount_cents, 0);
}

/** Total du devis accepté ou envoyé, paiements de tout type, acompte et reste. */
export function weddingPaymentSummary(input: {
  quotes: readonly WeddingPaymentQuote[];
  payments: readonly WeddingPayment[];
  invoices?: readonly WeddingPaymentInvoice[];
  deposits?: readonly WeddingPaymentDeposit[];
}): WeddingPaymentSummary {
  const totalCents = quoteTotalCents(input.quotes);
  const paidCents = input.payments.reduce((sum, payment) => sum + payment.amount_cents, 0);
  const depositRow = (input.deposits ?? []).find((deposit) => deposit.amount_cents > 0) ?? null;
  const depositAmountCents = depositRow?.amount_cents ?? (totalCents > 0 ? depositCents(totalCents) : 0);
  const depositPaid = depositAmountCents > 0 && (paidCents >= depositAmountCents || depositRow?.status === "paid");
  const remainingCents = Math.max(0, totalCents - paidCents);
  const unpaidInvoice = (input.invoices ?? []).find(
    (invoice) => invoice.amount_cents > 0 && invoice.status !== "paid" && !/avoir|acompte/i.test(invoice.title) && invoice.due_on,
  );
  const anyDue = (input.invoices ?? []).find((invoice) => invoice.amount_cents > 0 && invoice.status !== "paid" && invoice.due_on);
  const balanceDueOn = unpaidInvoice?.due_on ?? anyDue?.due_on ?? depositRow?.due_on ?? null;
  return { totalCents, paidCents, depositAmountCents, depositPaid, remainingCents, balanceDueOn };
}
