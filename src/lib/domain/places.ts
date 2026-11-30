export const PLACE_KINDS = ["ceremony", "reception", "lodging", "preparation"] as const;

export type PlaceKind = (typeof PLACE_KINDS)[number];

const LABELS: Record<PlaceKind, string> = {
  ceremony: "Cérémonie",
  reception: "Réception",
  lodging: "Hébergement",
  preparation: "Préparatifs",
};

export function isPlaceKind(value: string): value is PlaceKind {
  return (PLACE_KINDS as readonly string[]).includes(value);
}

export function placeKindLabel(kind: PlaceKind): string {
  return LABELS[kind];
}

export function coordinatesOk(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (Math.abs(latitude) < 0.000001 && Math.abs(longitude) < 0.000001) return false;
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}
