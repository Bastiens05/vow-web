/** Identité légale publique. L'adresse de domiciliation est publique. L'adresse personnelle d'Arcins ne doit jamais apparaître. */
export const LEGAL_SIRET = "934 683 624 00019";
export const LEGAL_SIREN = "934 683 624";
export const LEGAL_ADDRESS_DEFAULT = "Bastien Sellier EI, 33 rue de la Chaussée d'Antin, 75009 Paris";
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

export function legalMediatorConfirmed(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEGAL_MEDIATOR_CONFIRMED === "true";
}

export function legalPlaceholderOpen(env: Record<string, string | undefined> = process.env): boolean {
  const mediatorMissing = legalMediatorConfirmed(env) && !LEGAL_MEDIATOR.trim();
  return !LEGAL_SIRET.trim() || mediatorMissing || !legalPublishedAt(env).trim();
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
    .replaceAll("[SIRET]", LEGAL_SIRET)
    .replaceAll("[adresse]", addressLine)
    .replaceAll("[médiateur]", LEGAL_MEDIATOR)
    .replaceAll("[date]", legalPublishedAt(env));
}
