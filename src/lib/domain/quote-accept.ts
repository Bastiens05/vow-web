export function coupleCanAcceptQuote(input: {
  isCoupleMember: boolean;
  quoteWeddingId: string;
  weddingId: string;
  status: string;
}): { ok: true } | { ok: false; error: string } {
  if (!input.isCoupleMember) return { ok: false, error: "Seul le couple de ce mariage peut accepter le devis." };
  if (!input.quoteWeddingId || input.quoteWeddingId !== input.weddingId) return { ok: false, error: "Devis introuvable." };
  if (input.status !== "sent") return { ok: false, error: "Le devis doit être envoyé pour être accepté." };
  return { ok: true };
}

export function quoteAcceptWroteOne(count: number) {
  return count === 1;
}
