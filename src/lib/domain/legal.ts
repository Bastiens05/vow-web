/** Numéro affiché dans les mentions légales. À remplacer ici le jour où Ringlink a le sien. */
export const LEGAL_PHONE = "06 89 11 80 12";

const LEGAL_PHONE_PENDING = "Numéro communiqué prochainement";

export function legalPhoneDisplay(phone: string = LEGAL_PHONE): string {
  const value = phone.trim();
  return value.length > 0 ? value : LEGAL_PHONE_PENDING;
}
