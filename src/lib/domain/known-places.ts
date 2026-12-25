export type KnownPlaceInput = {
  venueName?: string | null;
  venueCity?: string | null;
  ceremony?: string | null;
  reception?: string | null;
  stops?: readonly { label?: string | null; address?: string | null }[];
  stored?: readonly { label?: string | null }[];
};

/** The places the home tile, the map and the wedding card all count. */
export function knownPlaces(input: KnownPlaceInput): string[] {
  const found: string[] = [];
  for (const place of input.stored ?? []) push(found, place.label);
  push(found, input.ceremony);
  push(found, input.reception);
  for (const stop of input.stops ?? []) push(found, stop.address || stop.label);
  if (found.length === 0) {
    const venue = [input.venueName, input.venueCity]
      .map((value) => value?.trim() ?? "")
      .filter((value) => value.length > 0)
      .join(" · ");
    push(found, venue);
  }
  return found;
}

export function placeLine(places: readonly string[]): string | null {
  return places[0] ?? null;
}

/** Toutes les adresses saisies, pour la fiche mariage. */
export function placeSummary(places: readonly string[]): string | null {
  if (places.length === 0) return null;
  return places.join(" · ");
}

function push(found: string[], value: string | null | undefined) {
  const label = value?.trim() ?? "";
  if (!label) return;
  const key = label.toLowerCase();
  if (found.some((item) => item.toLowerCase() === key)) return;
  found.push(label);
}
