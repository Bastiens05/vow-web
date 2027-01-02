import { seasonWeddingLabel } from "@/lib/domain/season-status";

export const SEASON_LIST_FILTERS = [
  { id: "all", label: "Tous" },
  { id: "signed", label: "Signé" },
  { id: "sent", label: "Devis envoyé" },
  { id: "open", label: "En cours" },
  { id: "undated", label: "Date à fixer" },
] as const;

export type SeasonListFilter = (typeof SEASON_LIST_FILTERS)[number]["id"];

export function seasonListBucket(input: { weddingDate: string | null; quoteStatuses: readonly string[] }): Exclude<SeasonListFilter, "all"> {
  if (!input.weddingDate) return "undated";
  const label = seasonWeddingLabel(input.quoteStatuses);
  if (label === "Signé") return "signed";
  if (label === "Devis envoyé") return "sent";
  return "open";
}

export function seasonListMatches(
  filter: SeasonListFilter,
  input: { weddingDate: string | null; quoteStatuses: readonly string[] },
): boolean {
  if (filter === "all") return true;
  return seasonListBucket(input) === filter;
}
