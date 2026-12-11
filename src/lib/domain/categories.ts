/** Trades a vendor can choose. Labels name the person or the trade, in French.
 *
 * The database enum `vendor_category` is not changed. `hair` is the stored
 * value for « Coiffure et maquillage » (it was « Coiffeur »). `makeup` and the
 * older `beauty` value display with the same label. Values no longer offered
 * stay readable.
 */

/** Offered when someone picks a trade, in the product order. No « Autre ». */
export const OFFERED_CATEGORIES = [
  "venue",
  "caterer",
  "photographer",
  "videographer",
  "dj",
  "planner",
  "florist",
  "hair",
  "attire",
] as const;

/** Every value the enum already accepts, including trades no longer offered. */
export const VENDOR_CATEGORIES = [
  "venue",
  "caterer",
  "cake",
  "wine",
  "photographer",
  "videographer",
  "dj",
  "animation",
  "planner",
  "officiant",
  "florist",
  "decor",
  "hair",
  "makeup",
  "attire",
  "stationery",
  "transport",
  "other",
] as const;

/** Kept so an existing coiffure-et-maquillage account is still a valid trade. */
export const LEGACY_CATEGORIES = ["beauty"] as const;

export const MUSIC_KINDS = ["dj", "band", "orchestra", "choir"] as const;

export type OfferedCategory = (typeof OFFERED_CATEGORIES)[number];
export type VendorCategory = (typeof VENDOR_CATEGORIES)[number] | (typeof LEGACY_CATEGORIES)[number];
export type MusicKind = (typeof MUSIC_KINDS)[number];

const LABELS: Record<VendorCategory, string> = {
  venue: "Lieu de réception",
  caterer: "Traiteur",
  cake: "Pâtissier",
  wine: "Caviste",
  photographer: "Photographe",
  videographer: "Vidéaste",
  dj: "DJ / Musicien",
  animation: "Animateur",
  planner: "Wedding planner",
  officiant: "Officiant",
  florist: "Fleuriste",
  decor: "Décorateur",
  hair: "Coiffure et maquillage",
  makeup: "Coiffure et maquillage",
  attire: "Créateur de robes et costumes",
  stationery: "Papetier",
  transport: "Transport avec chauffeur",
  other: "Autre",
  beauty: "Coiffure et maquillage",
};

const MUSIC_LABELS: Record<MusicKind, string> = {
  dj: "DJ",
  band: "Groupe",
  orchestra: "Orchestre",
  choir: "Chorale",
};

/** `hair`, `makeup` and `beauty` are one trade in the directory filter. */
const BEAUTY_STORED = ["hair", "makeup", "beauty"] as const;

export function isVendorCategory(value: string): value is VendorCategory {
  return (VENDOR_CATEGORIES as readonly string[]).includes(value) || (LEGACY_CATEGORIES as readonly string[]).includes(value);
}

export function isOfferedCategory(value: string): value is OfferedCategory {
  return (OFFERED_CATEGORIES as readonly string[]).includes(value);
}

/** A new choice must be one of the nine. An account may keep the value it already stores. */
export function tradeCanBeSaved(next: string, current: string | null | undefined): next is VendorCategory {
  if (!isVendorCategory(next)) return false;
  if (isOfferedCategory(next)) return true;
  return Boolean(current) && next === current;
}

/** Filter keys for one chip. Coiffure also finds the older makeup and beauty rows. */
export function categoriesMatchingFilter(filter: string): readonly string[] {
  if ((BEAUTY_STORED as readonly string[]).includes(filter)) return BEAUTY_STORED;
  return filter ? [filter] : [];
}

export function categoryLabel(category: VendorCategory): string {
  return LABELS[category];
}

/** Métier affiché sur une carte. Le profil prime, puis le métier choisi à l'invitation. */
export function vendorTradeLabel(category: string | null | undefined, invitedTrade?: string | null): string {
  const profile = category && isVendorCategory(category) && category !== "other" ? categoryLabel(category) : null;
  const invited = invitedTrade && isVendorCategory(invitedTrade) && invitedTrade !== "other" ? categoryLabel(invitedTrade) : null;
  if (profile) return profile;
  if (invited) return invited;
  if (category && isVendorCategory(category)) return categoryLabel(category);
  return "Prestataire";
}

export function isMusicKind(value: string): value is MusicKind {
  return (MUSIC_KINDS as readonly string[]).includes(value);
}

export function musicKindLabel(kind: MusicKind): string {
  return MUSIC_LABELS[kind];
}
