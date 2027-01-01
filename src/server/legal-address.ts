import { LEGAL_ADDRESS_DEFAULT, LEGAL_ADDRESS_ON_REQUEST } from "@/lib/legal-config";

export function legalShowAddress(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEGAL_SHOW_ADDRESS !== "false";
}

export function legalAddressValue(env: Record<string, string | undefined> = process.env): string {
  return env.LEGAL_ADDRESS?.trim() || LEGAL_ADDRESS_DEFAULT;
}

export function isHomeAddress(value: string): boolean {
  return /arcins|cagnac|33460/i.test(value);
}

/** Remplace l'adresse personnelle d'Arcins par l'adresse de domiciliation. */
export function publicPostalAddress(value: string, env: Record<string, string | undefined> = process.env): string {
  const trimmed = value.trim();
  if (isHomeAddress(trimmed)) return legalAddressLine(env);
  return trimmed;
}

/** Texte affichable. L'adresse de domiciliation est publiée sauf si LEGAL_SHOW_ADDRESS=false. */
export function legalAddressLine(env: Record<string, string | undefined> = process.env): string {
  const address = legalAddressValue(env);
  if (legalShowAddress(env) && address && !isHomeAddress(address)) return address;
  return LEGAL_ADDRESS_ON_REQUEST;
}

export function stripeLiveMode(env: Record<string, string | undefined> = process.env): boolean {
  return env.STRIPE_MODE === "live" || (env.STRIPE_SECRET_KEY ?? "").startsWith("sk_live");
}

/** En live, le paiement exige une adresse publiée. */
export function liveCheckoutBlocked(env: Record<string, string | undefined> = process.env): boolean {
  if (!stripeLiveMode(env)) return false;
  return !legalShowAddress(env) || legalAddressValue(env).length === 0;
}
