export function albumFavoriteLimitReached(count: number, limit: number): boolean {
  return limit > 0 && count >= limit;
}

export function albumFavoriteLabel(count: number, limit: number): string {
  if (limit <= 0) return `${count} favori${count > 1 ? "s" : ""}`;
  return `${count} / ${limit} favori${limit > 1 ? "s" : ""}`;
}

export function canToggleAlbumFavorite(input: { currentlyFavorite: boolean; count: number; limit: number; validated: boolean }): string | null {
  if (input.validated) return "La sélection est déjà validée.";
  if (!input.currentlyFavorite && albumFavoriteLimitReached(input.count, input.limit)) {
    return `La limite de ${input.limit} photos pour l'album est atteinte.`;
  }
  return null;
}
