export type StripeInvoiceRow = {
  id: string;
  number: string | null;
  created: string;
  amountCents: number;
  status: string | null;
  pdfUrl: string | null;
};

export function stripeInvoicesFromList(payload: unknown): StripeInvoiceRow[] {
  const data = payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data) ? (payload as { data: unknown[] }).data : [];
  return data.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const invoice = entry as Record<string, unknown>;
    if (typeof invoice.id !== "string") return [];
    const created = typeof invoice.created === "number" ? new Date(invoice.created * 1000).toISOString() : "";
    const amount = typeof invoice.amount_paid === "number" ? invoice.amount_paid : typeof invoice.total === "number" ? invoice.total : 0;
    const pdf = typeof invoice.invoice_pdf === "string" ? invoice.invoice_pdf : typeof invoice.hosted_invoice_url === "string" ? invoice.hosted_invoice_url : null;
    return [
      {
        id: invoice.id,
        number: typeof invoice.number === "string" ? invoice.number : null,
        created,
        amountCents: amount,
        status: typeof invoice.status === "string" ? invoice.status : null,
        pdfUrl: pdf,
      },
    ];
  });
}
