import type { OfferedCategory, VendorCategory } from "./categories";
import { fieldsForTrade } from "./profile";
import { canSeeBeauty, canSeeDiets, canSeeMusicPlaylist, canSeeShots } from "./trades";

/** What the couple writes once. Each line is shared only with the trades that need it. */
export type CircleSlice =
  | "invités"
  | "régimes"
  | "horaires"
  | "lieux"
  | "déroulé"
  | "photos de groupe"
  | "musiques"
  | "ouverture de bal"
  | "contacts"
  | "beauté"
  | "palette";

const SHARED: CircleSlice[] = ["déroulé", "lieux", "contacts"];

/** Useful slice of the couple's single entry, for one of the nine trades. */
/** Le bloc « Utile à votre métier » n'existe que dans l'espace prestataire. */
export function showsTradeSlices(viewer: "couple" | "vendor"): boolean {
  return viewer === "vendor";
}

export function slicesForTrade(category: VendorCategory | null): CircleSlice[] {
  if (!category) {
    return [
      "invités",
      "régimes",
      "horaires",
      "lieux",
      "déroulé",
      "photos de groupe",
      "musiques",
      "ouverture de bal",
      "contacts",
      "beauté",
      "palette",
    ];
  }
  if (category === "planner") {
    return slicesForTrade(null).filter((slice) => slice !== "régimes");
  }
  const slices = new Set<CircleSlice>(SHARED);
  const facts = new Set(fieldsForTrade(category).map((field) => field.key));
  if (facts.has("guest_adults") || facts.has("guest_children")) slices.add("invités");
  if (canSeeDiets("vendor", category) || facts.has("diets")) slices.add("régimes");
  if (facts.has("ceremony_time") || facts.has("dinner_time") || facts.has("access_time") || facts.has("party_end")) slices.add("horaires");
  if (canSeeShots("vendor", category)) slices.add("photos de groupe");
  if (canSeeMusicPlaylist("vendor", category)) slices.add("musiques");
  if (facts.has("first_dance")) slices.add("ouverture de bal");
  if (canSeeBeauty("vendor", category) && category !== "photographer") slices.add("beauté");
  if (facts.has("color_palette")) slices.add("palette");
  return [...slices];
}

export function tradeSees(category: OfferedCategory, slice: CircleSlice): boolean {
  return slicesForTrade(category).includes(slice);
}

/** A person without an account. Not one of the nine signup trades. */
export type CircleContact = {
  id: string;
  name: string;
  trade: string;
  phone: string;
};

export const CIRCLE_CONTACTS = "circle_contacts";

export function parseCircleContacts(raw: string | undefined): CircleContact[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const contacts: CircleContact[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== "object") continue;
      const record = row as { id?: unknown; name?: unknown; trade?: unknown; phone?: unknown };
      const name = typeof record.name === "string" ? record.name.trim() : "";
      const trade = typeof record.trade === "string" ? record.trade.trim() : "";
      const phone = typeof record.phone === "string" ? record.phone.trim() : "";
      const id = typeof record.id === "string" ? record.id : "";
      if (!id || name.length < 2 || trade.length < 2) continue;
      contacts.push({ id, name: name.slice(0, 80), trade: trade.slice(0, 60), phone: phone.slice(0, 30) });
    }
    return contacts;
  } catch {
    return [];
  }
}

export function serializeCircleContacts(contacts: readonly CircleContact[]): string {
  return JSON.stringify(contacts);
}

export function circleContactIssue(input: { name: string; trade: string; phone: string }): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 80) return "Indiquez le nom.";
  if (input.trade.trim().length < 2 || input.trade.trim().length > 60) return "Indiquez le métier, librement.";
  const phone = input.phone.trim();
  if (phone && !/^[0-9+().\s-]{6,30}$/.test(phone)) return "Le téléphone n'est pas lisible.";
  return null;
}
