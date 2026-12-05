/** Numéro public de Ringlink. Laisser vide tant qu'il n'est pas attribué. */
export const LEGAL_PHONE = "";

const LEGAL_PHONE_PENDING = "Numéro communiqué prochainement";

export function legalPhoneDisplay(phone: string = LEGAL_PHONE): string {
  const value = phone.trim();
  return value.length > 0 ? value : LEGAL_PHONE_PENDING;
}
