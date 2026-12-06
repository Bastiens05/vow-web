export type MapPoint = { latitude: number; longitude: number };

function query(address: string, point?: MapPoint | null): string {
  return point ? `${point.latitude},${point.longitude}` : address;
}

export function googleMapsUrl(address: string, point?: MapPoint | null): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query(address, point))}`;
}

export function appleMapsUrl(address: string, point?: MapPoint | null): string {
  if (!point) return `https://maps.apple.com/?q=${encodeURIComponent(address)}`;
  return `https://maps.apple.com/?ll=${point.latitude},${point.longitude}&q=${encodeURIComponent(address)}`;
}

export function googleDirectionsUrl(origin: string, destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
}

/** Directions to one place. The maps app starts from the current position. */
export function googleDirectionsTo(destination: string, point?: MapPoint | null): string {
  const target = point ? `${point.latitude},${point.longitude}` : destination;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`;
}

export function appleDirectionsUrl(origin: string, destination: string): string {
  return `https://maps.apple.com/?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(destination)}`;
}

export function appleDirectionsTo(destination: string, point?: MapPoint | null): string {
  if (!point) return `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}`;
  return `https://maps.apple.com/?daddr=${point.latitude},${point.longitude}&q=${encodeURIComponent(destination)}`;
}

export function looksLikeAddress(value: string): boolean {
  const text = value.trim();
  return text.length >= 8 && (/\d/.test(text) || text.includes(","));
}

/** Adresse saisie par le couple, sinon le nom de l'étape avec la ville. */
export function itineraryQuery(input: {
  step?: string | null;
  address?: string | null;
  city?: string | null;
  places?: readonly { label?: string | null; address?: string | null }[];
}): string {
  const step = input.step?.trim() ?? "";
  const direct = input.address?.trim() ?? "";
  if (looksLikeAddress(direct)) return direct;
  const stepKey = step.toLocaleLowerCase("fr");
  for (const place of input.places ?? []) {
    const address = place.address?.trim() ?? "";
    if (!looksLikeAddress(address) || !stepKey) continue;
    const label = place.label?.trim().toLocaleLowerCase("fr") ?? "";
    const addressKey = address.toLocaleLowerCase("fr");
    const labelMatches = label.length >= 3 && (label === stepKey || stepKey.includes(label) || label.includes(stepKey));
    if (labelMatches || addressKey.includes(stepKey)) return address;
  }
  if (looksLikeAddress(step)) return step;
  const city = input.city?.trim() ?? "";
  if (step && city && !stepKey.includes(city.toLocaleLowerCase("fr"))) return `${step}, ${city}`;
  return step || city;
}
