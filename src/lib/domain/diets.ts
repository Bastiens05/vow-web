/** Régimes et les 14 allergènes du règlement UE 1169/2011. Pas de contact. */

export const DIETS = ["none", "vegetarian", "vegan", "no_pork", "halal", "kosher", "child"] as const;

export const ALLERGENS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "lupin",
  "molluscs",
] as const;

export type Diet = (typeof DIETS)[number];
export type Allergen = (typeof ALLERGENS)[number];

const DIET_LABELS: Record<Diet, string> = {
  none: "Aucun",
  vegetarian: "Végétarien",
  vegan: "Végan",
  no_pork: "Sans porc",
  halal: "Halal",
  kosher: "Casher",
  child: "Enfant",
};

const ALLERGEN_LABELS: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaceans: "Crustacés",
  eggs: "Œufs",
  fish: "Poissons",
  peanuts: "Arachides",
  soy: "Soja",
  milk: "Lait",
  nuts: "Fruits à coque",
  celery: "Céleri",
  mustard: "Moutarde",
  sesame: "Sésame",
  sulphites: "Sulfites",
  lupin: "Lupin",
  molluscs: "Mollusques",
};

const EMAIL = /@/;
const PHONE = /(?:(?:\+|00)33[\s.-]?|0)[1-9](?:[\s.-]?\d{2}){4}/;

export type DietGuest = {
  guestId: string;
  fullName: string;
  diet: Diet;
  allergens: Allergen[];
  note: string;
  recorded: boolean;
};

export function isDiet(value: string): value is Diet {
  return (DIETS as readonly string[]).includes(value);
}

export function isAllergen(value: string): value is Allergen {
  return (ALLERGENS as readonly string[]).includes(value);
}

/** Texte libre du RSVP public vers le code de guest_diets. */
export function parseRsvpDiet(raw: string): { diet: Diet; allergens: Allergen[] } {
  const lowered = raw.trim().toLowerCase();
  let diet: Diet = "none";
  if (/v[ée]g[ée]tarien|vegetarian/.test(lowered)) diet = "vegetarian";
  else if (/v[ée]gan|^vegan$/.test(lowered)) diet = "vegan";
  else if (lowered.includes("halal")) diet = "halal";
  else if (/casher|kosher/.test(lowered)) diet = "kosher";
  else if (/sans porc|no pork/.test(lowered)) diet = "no_pork";
  else if (lowered.includes("enfant") || lowered === "child") diet = "child";
  const allergens: Allergen[] = lowered.includes("gluten") ? ["gluten"] : [];
  return { diet, allergens };
}

/** Invités qui ont un régime ou un allergène, pas le nombre de types. */
export function concernedDietCount(rows: readonly { diet: string | null; allergens?: readonly string[] | null }[]): number {
  return rows.filter((row) => (row.diet != null && row.diet !== "none") || (row.allergens?.length ?? 0) > 0).length;
}

export function dietLabel(diet: Diet): string {
  return DIET_LABELS[diet];
}

export function allergenLabel(allergen: Allergen): string {
  return ALLERGEN_LABELS[allergen];
}

export function parseAllergens(values: readonly string[]): Allergen[] | null {
  const unique: Allergen[] = [];
  for (const value of values) {
    if (!isAllergen(value)) return null;
    if (!unique.includes(value)) unique.push(value);
  }
  return ALLERGENS.filter((code) => unique.includes(code));
}

/** La précision décrit l'allergie. Elle ne porte ni adresse, ni téléphone. */
export function dietNoteIssue(note: string): string | null {
  const clean = note.trim();
  if (clean.length > 400) return "La précision est trop longue.";
  if (EMAIL.test(clean)) return "N'indiquez pas d'e-mail dans la précision.";
  if (PHONE.test(clean)) return "N'indiquez pas de téléphone dans la précision.";
  return null;
}

/** Accord du couple avant d'envoyer des totaux au traiteur. Jamais de noms. */
export const DIET_SHARE = "diet_share";

const DIET_PLURAL: Record<Diet, string> = {
  none: "sans régime particulier",
  vegetarian: "végétariens",
  vegan: "végans",
  no_pork: "sans porc",
  halal: "halal",
  kosher: "casher",
  child: "enfants",
};

/** Totaux seulement. Aucun nom, aucune précision libre. */
export function sharedDietSummary(rows: readonly { diet: Diet; allergens: readonly Allergen[] }[]): string {
  const diets = dietTotals(rows).filter((row) => row.diet !== "none");
  const allergens = allergenTotals(rows);
  const parts = [
    ...diets.map((row) => `${row.count} ${row.count > 1 ? DIET_PLURAL[row.diet] : dietLabel(row.diet).toLocaleLowerCase("fr")}`),
    ...allergens.map((row) => `${row.count} sans ${row.label.toLocaleLowerCase("fr")}`),
  ];
  return parts.join(", ");
}

export function dietTotals(rows: readonly { diet: Diet }[]): { diet: Diet; label: string; count: number }[] {
  return DIETS.map((diet) => ({
    diet,
    label: dietLabel(diet),
    count: rows.filter((row) => row.diet === diet).length,
  })).filter((row) => row.count > 0);
}

export function allergenTotals(rows: readonly { allergens: readonly Allergen[] }[]): { allergen: Allergen; label: string; count: number }[] {
  return ALLERGENS.map((allergen) => ({
    allergen,
    label: allergenLabel(allergen),
    count: rows.filter((row) => row.allergens.includes(allergen)).length,
  })).filter((row) => row.count > 0);
}

function csvCell(value: string): string {
  if (/[;"\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

/** CSV français, colonnes nom / régime / allergènes / précision. Pas de contact. */
export function dietsCsv(rows: readonly DietGuest[]): string {
  const header = ["Nom", "Régime", "Allergènes", "Précision"];
  const lines = [...rows]
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"))
    .map((row) =>
      [
        row.fullName,
        row.recorded ? dietLabel(row.diet) : "Non renseigné",
        row.allergens.map(allergenLabel).join(", "),
        row.note,
      ]
        .map(csvCell)
        .join(";"),
    );
  return `\uFEFF${header.join(";")}\n${lines.join("\n")}${lines.length > 0 ? "\n" : ""}`;
}
