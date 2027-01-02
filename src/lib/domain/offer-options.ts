export const OPTION_MARK = "__ringlink_option__";

import { getTrade } from "@/trades";

export const DEFAULT_OFFER_OPTIONS = [
  { title: "Album 30 × 30 supplémentaire", description: "Ajouté à une formule ou commandé après la livraison", priceCents: 65000 },
  { title: "Page d’album en plus", description: "Option proposée avec la formule", priceCents: 2400 },
  { title: "Coffret de tirages", description: "Option proposée avec la formule", priceCents: 32000 },
] as const;

export function defaultOfferOptions(category: string | null | undefined) {
  const options = getTrade(category).quotes.defaultOptions;
  return options.length > 0 ? options : [];
}

export function isOfferOption(offer: { description?: string | null }): boolean {
  return (offer.description ?? "").startsWith(OPTION_MARK);
}

export function optionDescription(detail: string): string {
  const clean = detail.replace(OPTION_MARK, "").trim();
  return `${OPTION_MARK}${clean}`;
}

export function optionDetail(description: string | null | undefined): string {
  return (description ?? "").replace(OPTION_MARK, "").trim();
}
