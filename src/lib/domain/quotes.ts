export const QUOTE_STATUSES = ["draft", "sent", "accepted", "refused", "invoiced"] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export function isQuoteStatus(value: string): value is QuoteStatus {
  return (QUOTE_STATUSES as readonly string[]).includes(value);
}

/** Libellé français pour le prestataire et le couple. */
export function quoteStatusLabel(status: string, audience: "vendor" | "couple" = "vendor"): string {
  if (status === "draft") return "Brouillon";
  if (status === "sent") return audience === "couple" ? "À accepter" : "Envoyé · en attente du couple";
  if (status === "accepted" || status === "signed") return "Accepté";
  if (status === "refused") return "Refusé";
  if (status === "invoiced") return "Facturé";
  return "En cours";
}

/** Phrase du dossier prestataire, y compris après un refus du couple. */
export function quoteDossierSummary(statuses: readonly string[]): string {
  if (statuses.some((status) => quoteAcceptedForBilling(status))) return "Devis accepté.";
  if (statuses.some((status) => status === "sent")) return "Devis envoyé, en attente du couple.";
  if (statuses.some((status) => status === "refused")) return "Devis refusé.";
  if (statuses.length) return "Devis en brouillon. Envoyez-le au couple pour qu'il puisse l'accepter.";
  return "Aucun devis pour l'instant.";
}

/** Le couple a accepté : acompte, facture et avoir peuvent être émis. */
export function quoteAcceptedForBilling(status: string): boolean {
  return status === "accepted" || status === "signed" || status === "invoiced";
}

export function quoteCanBeSent(status: string): boolean {
  return status === "draft";
}
