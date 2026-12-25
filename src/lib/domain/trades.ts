import type { VendorCategory } from "./categories";

export type Sheet = "practical" | "photos" | "guests" | "music";

const PHOTO_TRADES: readonly VendorCategory[] = ["photographer", "videographer"];
const GUEST_TRADES: readonly VendorCategory[] = ["caterer", "venue"];

export function sheetsFor(role: "vendor" | "couple", category: VendorCategory | null): Sheet[] {
  if (role === "couple" || category === "planner") return ["practical", "photos", "guests", "music"];
  const sheets: Sheet[] = ["practical"];
  if (category && PHOTO_TRADES.includes(category)) sheets.push("photos");
  if (category && GUEST_TRADES.includes(category)) sheets.push("guests");
  if (category === "dj") sheets.push("music");
  return sheets;
}

export function canSeeSheet(role: "vendor" | "couple", category: VendorCategory | null, sheet: Sheet): boolean {
  return sheetsFor(role, category).includes(sheet);
}

/** The song list is for the couple and the DJ. The planner keeps the other sheets, not these titles. */
export function canSeeMusicPlaylist(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  return role === "couple" || category === "dj";
}

const DIET_TRADES: readonly VendorCategory[] = ["caterer", "cake"];

/** Diets and allergens: the couple, the caterer and the pastry chef. Not the venue, not the planner. */
export function canSeeDiets(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category !== null && DIET_TRADES.includes(category);
}

const SEATING_TRADES: readonly VendorCategory[] = ["caterer", "venue", "planner"];

/** Seating plan: the couple, the caterer, the venue and the planner. Diets stay with the couple and the caterer. */
export function canSeeSeating(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category !== null && SEATING_TRADES.includes(category);
}

export function canSeeSeatingDiets(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  return role === "couple" || category === "caterer";
}

const SHOT_TRADES: readonly VendorCategory[] = ["photographer", "videographer"];

/** Shot list: the couple, the photographer and the videographer. */
export function canSeeShots(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category !== null && SHOT_TRADES.includes(category);
}

const BEAUTY_READ: readonly VendorCategory[] = ["hair", "makeup", "beauty", "photographer"];
const BEAUTY_EDIT: readonly VendorCategory[] = ["hair", "makeup", "beauty"];

/** Beauty schedule: couple, hair, makeup, and the photographer reads it. */
export function canSeeBeauty(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category !== null && BEAUTY_READ.includes(category);
}

export function canEditBeauty(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category !== null && BEAUTY_EDIT.includes(category);
}

export function canDeliver(role: "vendor" | "couple", category: VendorCategory | null): boolean {
  if (role === "couple") return true;
  return category === "photographer" || category === "videographer";
}

const OFFER_EXAMPLES: Record<VendorCategory, string> = {
  photographer: "Reportage journée",
  videographer: "Film de la journée",
  dj: "Soirée dansante",
  florist: "Bouquet et compositions",
  caterer: "Repas",
  venue: "Location de la salle",
  planner: "Coordination du jour",
  beauty: "Coiffure et maquillage",
  hair: "Coiffure",
  makeup: "Maquillage",
  cake: "Pièce montée",
  wine: "Boissons",
  animation: "Animation",
  decor: "Décoration",
  attire: "Tenues",
  stationery: "Faire-part",
  transport: "Trajet",
  officiant: "Cérémonie",
  other: "Prestation",
};

/** A title hint for a quote or an offer. Never a price. */
export function offerExample(category: VendorCategory | null): string {
  if (!category) return "Prestation";
  return OFFER_EXAMPLES[category];
}

export function pratiqueLabel(role: "vendor" | "couple", category: VendorCategory | null): string | null {
  const sheets = sheetsFor(role, category);
  const extra = sheets.filter((sheet) => sheet !== "practical");
  if (role === "vendor" && extra.length === 0) return "Infos";
  if (extra.length === 1 && extra[0] === "photos") return "Groupes";
  if (extra.length === 1 && extra[0] === "guests") return "Invités";
  if (extra.length === 1 && extra[0] === "music") return "Musique";
  if (extra.length === 0) return null;
  return "Pratique";
}
