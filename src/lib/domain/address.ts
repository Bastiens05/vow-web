export type AddressSuggestion = {
  label: string;
  street: string;
  postcode: string;
  city: string;
  latitude: number;
  longitude: number;
};

type BanFeature = {
  properties?: { label?: string; name?: string; postcode?: string; city?: string };
  geometry?: { coordinates?: number[] };
};

type PhotonFeature = {
  properties?: { name?: string; city?: string; postcode?: string; countrycode?: string; country?: string; street?: string; housenumber?: string };
  geometry?: { coordinates?: number[] };
};

export function suggestionsFromPhoton(body: unknown): AddressSuggestion[] {
  const features = (body as { features?: PhotonFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const suggestions: AddressSuggestion[] = [];
  for (const feature of features) {
    const country = (feature.properties?.countrycode ?? feature.properties?.country ?? "").toUpperCase();
    if (country && country !== "FR" && country !== "FRANCE") continue;
    const name = feature.properties?.name?.trim() || [feature.properties?.housenumber, feature.properties?.street].filter(Boolean).join(" ").trim();
    const city = feature.properties?.city?.trim() || "";
    const postcode = feature.properties?.postcode?.trim() || "";
    const coordinates = feature.geometry?.coordinates;
    const longitude = coordinates?.[0];
    const latitude = coordinates?.[1];
    if (!name || typeof longitude !== "number" || typeof latitude !== "number") continue;
    const label = [name, postcode, city].filter(Boolean).join(" ");
    suggestions.push({ label, street: name, postcode, city, latitude, longitude });
    if (suggestions.length === 5) break;
  }
  return suggestions;
}

export function suggestionsFromBan(body: unknown): AddressSuggestion[] {
  const features = (body as { features?: BanFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const suggestions: AddressSuggestion[] = [];
  for (const feature of features) {
    const label = feature.properties?.label?.trim() ?? "";
    const coordinates = feature.geometry?.coordinates;
    const longitude = coordinates?.[0];
    const latitude = coordinates?.[1];
    if (!label || typeof longitude !== "number" || typeof latitude !== "number") continue;
    suggestions.push({
      label,
      street: feature.properties?.name?.trim() || label,
      postcode: feature.properties?.postcode?.trim() || "",
      city: feature.properties?.city?.trim() || "",
      latitude,
      longitude,
    });
    if (suggestions.length === 5) break;
  }
  return suggestions;
}
