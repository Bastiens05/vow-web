import type { VendorCategory } from "@/lib/domain/categories";

const GENERIC = ["Merci, c'est noté", "Je vous confirme l'heure", "Je suis en route"];

const BY_TRADE: Partial<Record<VendorCategory, string[]>> = {
  photographer: [
    "Merci, je vous confirme l'heure",
    "Voici votre galerie",
    "Pouvez-vous compléter le questionnaire ?",
    "Je suis en route",
    "Les photos de la journée sont prêtes",
  ],
  videographer: [
    "Merci, je vous confirme l'heure",
    "Le film est en cours de montage",
    "Pouvez-vous compléter le questionnaire ?",
    "Je suis en route",
  ],
  dj: [
    "Je vous confirme l'heure d'installation",
    "Quelle est votre première danse ?",
    "La playlist de la soirée est prête",
    "Je suis en route",
  ],
  caterer: ["Je confirme le nombre de couverts", "Les régimes sont-ils à jour ?", "L'horaire du repas est noté", "Je suis en route"],
  cake: ["Je confirme le gâteau", "L'horaire de la pièce montée est noté", "Je suis en route"],
  florist: ["Je confirme les bouquets", "L'horaire de la livraison est noté", "Je suis en route"],
  hair: ["Je confirme l'heure du coiffage", "Je suis en route", "Le planning beauté est noté"],
  makeup: ["Je confirme l'heure du maquillage", "Je suis en route", "Le planning beauté est noté"],
  beauty: ["Je confirme l'heure du rendez-vous", "Je suis en route", "Le planning beauté est noté"],
  planner: ["C'est noté dans le déroulé", "Pouvez-vous confirmer l'horaire ?", "Je fais le point avec l'équipe"],
  venue: ["Je confirme l'accès à la salle", "L'horaire d'ouverture est noté", "Je vous attends"],
  officiant: ["Je confirme l'heure de la cérémonie", "Avez-vous vos textes ?", "Je suis en route"],
};

/** Trois à cinq réponses, propres au métier. */
export function defaultQuickReplies(category: VendorCategory | null): string[] {
  const rows = (category && BY_TRADE[category]) || GENERIC;
  return rows.slice(0, 5);
}

export function cleanQuickReplies(values: readonly string[]): { replies: string[] } | { error: string } {
  const replies = values.map((value) => value.trim().replace(/\s+/g, " ")).filter((value) => value.length > 0);
  if (replies.length < 1 || replies.length > 5) return { error: "Gardez entre une et cinq réponses." };
  if (replies.some((value) => value.length > 180)) return { error: "Une réponse tient en 180 caractères." };
  return { replies };
}
