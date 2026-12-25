export const BUBBLE_STATUSES = ["to_sign", "signed", "paid"] as const;
export type BubbleStatus = (typeof BUBBLE_STATUSES)[number];

const STATUS_LABELS: Record<BubbleStatus, string> = {
  to_sign: "À signer",
  signed: "Signé",
  paid: "Payé",
};

export function isBubbleStatus(value: string): value is BubbleStatus {
  return (BUBBLE_STATUSES as readonly string[]).includes(value);
}

export function bubbleStatusLabel(status: BubbleStatus): string {
  return STATUS_LABELS[status];
}

export function unpaidDocumentCents(documents: readonly { status: string; amountCents: number | null }[]): number {
  return documents.reduce((sum, document) => {
    if (document.status === "paid" || document.amountCents === null) return sum;
    return sum + document.amountCents;
  }, 0);
}

/** What the couple still owes on the trade's budget line, beside the unpaid documents. */
export function tradeBalance(input: { documentCents: number; budgetRemainingCents: number | null }): {
  documentCents: number;
  budgetRemainingCents: number | null;
} {
  return {
    documentCents: input.documentCents,
    budgetRemainingCents: input.budgetRemainingCents,
  };
}
