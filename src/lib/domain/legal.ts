const LEGAL_PHONE_PENDING = "Numéro communiqué prochainement";

export function legalPhoneDisplay(phone = ""): string {
  const value = phone.trim();
  return value.length > 0 ? value : LEGAL_PHONE_PENDING;
}
