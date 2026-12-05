import { suggestionsFromBan, suggestionsFromPhoton, type AddressSuggestion } from "@/lib/domain/address";

const GIRONDE = { lat: 44.8378, lon: -0.5792 };
const cache = new Map<string, { at: number; suggestions: AddressSuggestion[] }>();
const TTL = 5 * 60 * 1000;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const kind = params.get("kind") === "municipality" ? "municipality" : "place";
  if (query.length < 3) return Response.json({ suggestions: [] });
  const key = `${kind}:${query.toLocaleLowerCase("fr")}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return Response.json({ suggestions: hit.suggestions });
  const suggestions = kind === "municipality" ? await searchMunicipalities(query) : await searchPlaces(query);
  cache.set(key, { at: Date.now(), suggestions });
  return Response.json({ suggestions });
}

/** Photon first, then the French address API. ADDRESS_PROVIDER=google is the later hook; it does not replace Photon yet. */
async function searchPlaces(query: string): Promise<AddressSuggestion[]> {
  const photon = await fromPhoton(query);
  if (photon.length > 0) return photon;
  return fromBan(query);
}

async function fromPhoton(query: string): Promise<AddressSuggestion[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("lang", "fr");
  url.searchParams.set("limit", "8");
  url.searchParams.set("lat", String(GIRONDE.lat));
  url.searchParams.set("lon", String(GIRONDE.lon));
  const body = await fetchJson(url, 3500);
  return body ? suggestionsFromPhoton(body) : [];
}

async function fetchJson(url: string | URL, timeoutMs: number): Promise<unknown | null> {
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

async function searchMunicipalities(query: string): Promise<AddressSuggestion[]> {
  const sources = [
    `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query)}&type=municipality&autocomplete=1&limit=5`,
    `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(query)}&type=municipality&autocomplete=1&limit=5`,
  ];
  for (const source of sources) {
    const body = await fetchJson(source, 3500);
    const suggestions = body ? suggestionsFromBan(body) : [];
    if (suggestions.length > 0) return suggestions;
  }
  return [];
}

async function fromBan(query: string): Promise<AddressSuggestion[]> {
  const city = query.split(",").map((part) => part.trim()).filter((part) => part.length >= 3).at(-1) ?? "";
  const sources = [
    `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query)}&autocomplete=1&limit=5&lat=${GIRONDE.lat}&lon=${GIRONDE.lon}`,
    `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(query)}&autocomplete=1&limit=5`,
    city && city !== query.trim()
      ? `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(city)}&type=municipality&limit=1`
      : "",
  ].filter(Boolean);
  for (const source of sources) {
    const body = await fetchJson(source, 3500);
    const suggestions = body ? suggestionsFromBan(body) : [];
    if (suggestions.length > 0) return suggestions;
  }
  return [];
}
