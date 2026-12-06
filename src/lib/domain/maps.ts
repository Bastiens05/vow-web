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

export type ItineraryPlace = {
  label?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type ItineraryTarget = { query: string; point: MapPoint | null };

function placePoint(place: ItineraryPlace): MapPoint | null {
  const latitude = place.latitude;
  const longitude = place.longitude;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) < 0.000001 && Math.abs(longitude) < 0.000001) return null;
  return { latitude, longitude };
}

function street(place: ItineraryPlace): string {
  const address = place.address?.trim() ?? "";
  return looksLikeAddress(address) ? address : "";
}

function labelMatches(label: string, stepKey: string): boolean {
  if (stepKey.length < 3 || label.length < 3) return false;
  return label === stepKey || stepKey.includes(label) || label.includes(stepKey);
}

/** Adresse saisie par le couple. Le nom de l'étape ne sert que s'il n'existe aucune adresse. */
export function itineraryTarget(input: {
  step?: string | null;
  address?: string | null;
  city?: string | null;
  places?: readonly ItineraryPlace[];
}): ItineraryTarget {
  const step = input.step?.trim() ?? "";
  const city = input.city?.trim() ?? "";
  const direct = input.address?.trim() ?? "";
  const places = input.places ?? [];
  const stepKey = step.toLocaleLowerCase("fr");

  if (looksLikeAddress(direct)) return { query: direct, point: null };
  if (looksLikeAddress(step)) return { query: step, point: null };

  const labeled = places.find((place) => labelMatches((place.label ?? "").trim().toLocaleLowerCase("fr"), stepKey));
  if (labeled && street(labeled)) return { query: street(labeled), point: placePoint(labeled) };

  const namedInAddress = places.find((place) => {
    const address = street(place);
    return stepKey.length >= 3 && address.toLocaleLowerCase("fr").includes(stepKey);
  });
  if (namedInAddress) return { query: street(namedInAddress), point: placePoint(namedInAddress) };

  const addressed = places.filter((place) => street(place));
  if (addressed.length > 0) {
    const reception = addressed.find((place) => /réception|reception/i.test(place.label ?? ""));
    const chosen = reception ?? addressed[0];
    return { query: street(chosen), point: placePoint(chosen) };
  }

  const pinned = (labeled && placePoint(labeled) ? labeled : null) ?? places.find((place) => placePoint(place)) ?? null;
  if (pinned && placePoint(pinned)) {
    const name = pinned.label?.trim() || step;
    return { query: withCity(name, city), point: placePoint(pinned) };
  }

  const name = labeled?.label?.trim() || step;
  return { query: withCity(name, city), point: null };
}

function withCity(name: string, city: string): string {
  if (!name) return city;
  if (!city) return name;
  if (name.toLocaleLowerCase("fr").includes(city.toLocaleLowerCase("fr"))) return name;
  return `${name}, ${city}`;
}

export function itineraryQuery(input: {
  step?: string | null;
  address?: string | null;
  city?: string | null;
  places?: readonly ItineraryPlace[];
}): string {
  return itineraryTarget(input).query;
}
