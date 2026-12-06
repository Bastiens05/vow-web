/** Nom du produit dans les textes. Le logo, lui, est en capitales : RINGLINK. */
export const BRAND = "Ringlink";

/**
 * Phrases encore écrites par les fonctions SQL (sans migration).
 * Réécriture à l'affichage seulement : les codes `VOW-…` ne sont pas touchés,
 * car ce préfixe fait partie de la valeur stockée.
 */
export function presentStoredBrand(text: string): string {
  return text
    .replaceAll("VOW vous offre", `${BRAND} vous offre`)
    .replaceAll("Rendez-vous VOW", `Rendez-vous ${BRAND}`)
    .replaceAll("VOW ·", `${BRAND} ·`);
}
