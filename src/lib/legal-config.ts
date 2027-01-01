import { CONTACT_EMAIL } from "@/lib/contact";

/** Identité légale publique. L'adresse de domiciliation est publique. L'adresse personnelle d'Arcins ne doit jamais apparaître. */
export const LEGAL_SIREN = "934 683 624";
export const LEGAL_ADDRESS_DEFAULT = "Bastien Sellier EI, 33 rue de la Chaussée d'Antin, 75009 Paris";
export const LEGAL_MEDIATOR_NAME = "Société Médiation Professionnelle";
export const LEGAL_MEDIATOR_URL = "https://www.mediateur-consommation-smp.fr";
export const LEGAL_MEDIATOR_EMAIL = "saisine@mediateur-consommation-smp.fr";
export const LEGAL_MEDIATOR_SIGNED_ON = "30/11/2026";
export const LEGAL_MEDIATOR = `${LEGAL_MEDIATOR_NAME}, convention signée le ${LEGAL_MEDIATOR_SIGNED_ON}, saisine : ${LEGAL_MEDIATOR_EMAIL}`;
export const LEGAL_ADDRESS_ON_REQUEST = `Adresse communiquée sur demande à ${CONTACT_EMAIL}`;

export const DATA_EXPORT_AFTER_CANCEL =
  "L'export des données reste disponible 30 jours après la résiliation, puis les données sont supprimées.";

function frenchDate(value: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(value);
}

function digits(value: string): string {
  return value.replace(/\s/g, "");
}

function formatSiret(value: string): string {
  const clean = digits(value);
  return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6, 9)} ${clean.slice(9)}`;
}

/** SIRET complet seulement si LEGAL_SIRET contient 14 chiffres. Sinon le SIREN. */
export function legalRegistration(env: Record<string, string | undefined> = process.env): { label: "SIREN" | "SIRET"; value: string } {
  const configured = digits(env.LEGAL_SIRET ?? "");
  if (/^\d{14}$/.test(configured) && configured.startsWith(digits(LEGAL_SIREN))) {
    return { label: "SIRET", value: formatSiret(configured) };
  }
  return { label: "SIREN", value: LEGAL_SIREN };
}

export function legalRegistrationLine(env: Record<string, string | undefined> = process.env): string {
  const registration = legalRegistration(env);
  return `${registration.label} ${registration.value}`;
}

const LEGACY_RINGLINK_SIRET = "93468362400019";

/** Sur un PDF, l'ancien SIRET d'établissement cède la place au SIREN, sauf si LEGAL_SIRET est renseigné. */
export function documentRegistrationLine(siret: string, env: Record<string, string | undefined> = process.env): string {
  const clean = digits(siret);
  if (!clean) return "SIREN à compléter · SIRET à compléter";
  if (clean === LEGACY_RINGLINK_SIRET || clean === digits(LEGAL_SIREN)) {
    return legalRegistrationLine(env);
  }
  return `SIREN ${clean.slice(0, 9)} · SIRET ${clean}`;
}

/** Production : LEGAL_PUBLISHED_AT. Preview et local : date du build, sinon la date du jour. */
export function legalPublishedAt(env: Record<string, string | undefined> = process.env, now = new Date()): string {
  const published = env.LEGAL_PUBLISHED_AT?.trim();
  if (env.VERCEL_ENV === "production" && published) {
    const parsed = new Date(published);
    return Number.isNaN(parsed.getTime()) ? published : frenchDate(parsed);
  }
  const build = env.LEGAL_BUILD_DATE?.trim() || env.BUILD_DATE?.trim();
  if (build) {
    const parsed = new Date(build);
    return Number.isNaN(parsed.getTime()) ? build : frenchDate(parsed);
  }
  return frenchDate(now);
}

export function legalMediatorConfirmed(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEGAL_MEDIATOR_CONFIRMED !== "false";
}

export function legalPlaceholderOpen(env: Record<string, string | undefined> = process.env): boolean {
  const mediatorMissing = legalMediatorConfirmed(env) && !LEGAL_MEDIATOR.trim();
  return !legalRegistration(env).value.trim() || mediatorMissing || !legalPublishedAt(env).trim();
}

export function withoutUnconfirmedMediator(text: string, env: Record<string, string | undefined> = process.env): string {
  if (legalMediatorConfirmed(env)) return text;
  return text
    .split("\n")
    .filter((line) => !line.includes("[médiateur]"))
    .join("\n");
}

export function fillLegalPlaceholders(
  text: string,
  addressLine: string,
  env: Record<string, string | undefined> = process.env,
): string {
  return text
    .replaceAll("[immatriculation]", legalRegistrationLine(env))
    .replaceAll("[SIRET]", legalRegistration(env).value)
    .replaceAll("[adresse]", addressLine)
    .replaceAll("[médiateur]", LEGAL_MEDIATOR)
    .replaceAll("[date]", legalPublishedAt(env));
}
