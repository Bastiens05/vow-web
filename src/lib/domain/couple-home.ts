export const COUPLE_FONDS = ["ivoire", "chateau", "soleil"] as const;

export type CoupleFond = (typeof COUPLE_FONDS)[number];

export const COUPLE_FOND_KEY = "ringlink-couple-fond";

export type CoupleNext = { label: string; href: string };

/** Prochaine action réelle : questionnaire, signature, puis devis à valider. */
export function coupleVendorNext(input: {
  weddingId: string;
  unanswered: number;
  pendingSignatures: number;
  quotesToValidate: number;
}): CoupleNext | null {
  const base = `/mariage/${input.weddingId}`;
  if (input.unanswered > 0) return { label: "Répondre au questionnaire", href: `${base}/questions` };
  if (input.pendingSignatures > 0) return { label: "Signer un document", href: `${base}/documents` };
  if (input.quotesToValidate > 0) return { label: "Valider un devis", href: `${base}/devis` };
  return null;
}

export function coupleProgress(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

export function isCoupleFond(value: string | null | undefined): value is CoupleFond {
  return value === "ivoire" || value === "chateau" || value === "soleil";
}
