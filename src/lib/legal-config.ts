/** Identité légale publique. L'adresse postale n'est pas ici : elle vient de LEGAL_ADDRESS, côté serveur seulement. */
export const LEGAL_SIRET = "934 683 624 00019";
export const LEGAL_MEDIATOR_NAME = "Société Médiation Professionnelle";
export const LEGAL_MEDIATOR_URL = "https://www.mediateur-consommation-smp.fr";
export const LEGAL_MEDIATOR = `${LEGAL_MEDIATOR_NAME}, ${LEGAL_MEDIATOR_URL}`;
export const LEGAL_ADDRESS_ON_REQUEST = "Adresse communiquée sur demande à contact@ringlink.fr";

export const DATA_EXPORT_AFTER_CANCEL =
  "L'export des données reste disponible 30 jours après la résiliation, puis les données sont supprimées.";

function frenchDate(value: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(value);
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

export function legalPlaceholderOpen(env: Record<string, string | undefined> = process.env): boolean {
  return !LEGAL_SIRET.trim() || !LEGAL_MEDIATOR.trim() || !legalPublishedAt(env).trim();
}

export function fillLegalPlaceholders(
  text: string,
  addressLine: string,
  env: Record<string, string | undefined> = process.env,
): string {
  return text
    .replaceAll("[SIRET]", LEGAL_SIRET)
    .replaceAll("[adresse]", addressLine)
    .replaceAll("[médiateur]", LEGAL_MEDIATOR)
    .replaceAll("[date]", legalPublishedAt(env));
}
