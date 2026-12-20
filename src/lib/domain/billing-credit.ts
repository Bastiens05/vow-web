export function invoiceHasCreditNote(
  documents: readonly { kind: string; source_id: string | null }[],
  invoiceId: string,
) {
  return documents.some((document) => document.kind === "credit_note" && document.source_id === invoiceId);
}

export function creditNoteLabel(
  documents: readonly { kind: string; source_id: string | null; number_label: string | null }[],
  invoiceId: string,
) {
  return documents.find((document) => document.kind === "credit_note" && document.source_id === invoiceId)?.number_label ?? null;
}
