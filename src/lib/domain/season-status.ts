/** Libellé Ma saison : Signé seulement après acceptation du devis. */
export function seasonWeddingLabel(quoteStatuses: readonly string[]): string {
  if (quoteStatuses.some((status) => status === "accepted" || status === "signed" || status === "invoiced")) return "Signé";
  if (quoteStatuses.some((status) => status === "sent")) return "Devis envoyé";
  if (quoteStatuses.some((status) => status === "refused")) return "Refusé";
  if (quoteStatuses.some((status) => status === "draft")) return "Devis en cours";
  return "En cours";
}

export function seasonWeddingTone(quoteStatuses: readonly string[]): "signed" | "option" | "prospect" {
  if (quoteStatuses.some((status) => status === "accepted" || status === "signed" || status === "invoiced")) return "signed";
  if (quoteStatuses.some((status) => status === "sent" || status === "draft")) return "option";
  return "prospect";
}
