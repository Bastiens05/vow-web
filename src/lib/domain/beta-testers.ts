export const TESTER_PLACE_LIMIT = 20;
/** Date de fin du programme testeurs. Les candidatures non retenues sont supprimées 6 mois après. */
export const TESTER_PROGRAM_ENDS_AT = "2027-06-30";
export const TESTER_APPLICATION_RETENTION_MONTHS = 6;
export const TESTER_APPLICATION_WHY_MAX = 300;
export const TESTER_APPLICATION_NOTICE =
  "Vos données servent uniquement à étudier votre candidature au programme testeurs Ringlink. Elles sont supprimées 6 mois après la fin du programme si vous n'êtes pas retenu. Vous pouvez y accéder ou demander leur suppression à l'adresse contact.";
export const TESTER_FREE_DAYS = 90;
export const TESTER_INVITE_DAYS = 30;
export const TESTER_READONLY_DAYS = 30;
export const TESTER_REMINDER_DAYS = 15;
export const TESTER_CHARTER_VERSION = "testeurs-2027-01-02";
export const TESTER_DPA_VERSION = "2027-01-01";
export const TESTER_CGU_VERSION = "2027-01-01";
export const TESTER_CGV_VERSION = "2027-01-01";
export const TESTER_HOSTING_LINE = "Données hébergées dans l'Union européenne (Paris)";
export const TESTER_QUESTIONNAIRE_PLACEHOLDER = "";

/** Bastien : les 20 places fondateurs sont réservées aux 20 testeurs. Un testeur qui souscrit a toujours −30 % à vie. */
export const TESTER_FOUNDERS_RESERVED = true;

export const TESTER_CHARTER_CHECKBOX =
  "J'accepte la charte du programme testeurs";
export const TESTER_DPA_CHECKBOX =
  "J'accepte le contrat de sous-traitance des données personnelles : je suis responsable du traitement des données de mes couples et Ringlink agit comme sous-traitant.";
export const TESTER_CONSENT_UNDER =
  "J'accepte également les CGU et les règles d'utilisation des CGV d'abonnement, telles que prévues par la charte. Mes données sont traitées selon la politique de confidentialité. Studio est gratuit pendant 90 jours : aucune carte bancaire, aucun prélèvement automatique.";
export const TESTER_CONSENT_ERROR =
  "Pour activer votre accès testeur, acceptez la charte du programme testeurs et l'accord de traitement des données.";

export const TESTER_FOUNDERS_CLAUSE =
  "Jusqu'à 30 jours après la fin, vous pouvez souscrire volontairement un abonnement au tarif fondateur : 30 % de réduction, soit 48,30 € par mois pour Studio (TVA non applicable), selon l'article 7.2 des CGV d'abonnement, sans que la limite de 20 places vous soit opposée.";

export type BetaInviteStatus = "created" | "used" | "revoked";
export type BetaInviteDisplayStatus = "creee" | "utilisee" | "expiree" | "revoquee";

export type BetaInviteLike = {
  status: BetaInviteStatus;
  expires_at: string;
  used_at?: string | null;
  revoked_at?: string | null;
  lifetime_studio?: boolean | null;
};

export function betaInviteDisplayStatus(invite: BetaInviteLike, now = new Date()): BetaInviteDisplayStatus {
  if (invite.status === "revoked" || invite.revoked_at) return "revoquee";
  if (invite.status === "used" || invite.used_at) return "utilisee";
  if (new Date(invite.expires_at).getTime() <= now.getTime()) return "expiree";
  return "creee";
}

export function betaInviteOccupiesPlace(invite: BetaInviteLike, now = new Date()): boolean {
  if (invite.lifetime_studio) return false;
  const display = betaInviteDisplayStatus(invite, now);
  return display === "creee" || display === "utilisee";
}

export function occupiesFoundersPlace(invite: BetaInviteLike, now = new Date()): boolean {
  return betaInviteOccupiesPlace(invite, now);
}

export function testerPlacesTaken(invites: BetaInviteLike[], now = new Date()): number {
  return invites.filter((invite) => betaInviteOccupiesPlace(invite, now)).length;
}

export function testerPlacesLabel(taken: number, limit = TESTER_PLACE_LIMIT): string {
  return `${taken} / ${limit} places`;
}

export function canCreateTesterInvite(taken: number, lifetime = false, limit = TESTER_PLACE_LIMIT): boolean {
  if (lifetime) return true;
  return taken < limit;
}

export const LIFETIME_INVITE_LIMIT = 1;

export function lifetimeInviteUsed(invites: BetaInviteLike[]): boolean {
  return invites.some((invite) => invite.lifetime_studio && (invite.status === "used" || Boolean(invite.used_at)));
}

export function lifetimeInviteOpen(invites: BetaInviteLike[], now = new Date()): boolean {
  return invites.some((invite) => invite.lifetime_studio && betaInviteDisplayStatus(invite, now) === "creee");
}

export function lifetimePlacesLabel(used: boolean): string {
  return `${used ? 1 : 0} / ${LIFETIME_INVITE_LIMIT}`;
}

export function canCreateLifetimeInvite(invites: BetaInviteLike[], now = new Date()): boolean {
  return !lifetimeInviteUsed(invites) && !lifetimeInviteOpen(invites, now);
}

export function addonBillingAllowed(comped = false): boolean {
  void comped;
  return true;
}

export const LIFETIME_STUDIO_LABEL = "Studio offert à vie";
export const DIRECTORY_COMPED_LABEL = "Accès offert";

export function hasActiveSubscriptionForDirectory(billing: {
  status?: string | null;
  comped?: boolean | null;
} | null | undefined): boolean {
  if (!billing) return false;
  if (billing.comped) return true;
  return billing.status === "active";
}

export function directorySubscriptionLabel(billing: {
  status?: string | null;
  comped?: boolean | null;
} | null | undefined): string | null {
  if (!hasActiveSubscriptionForDirectory(billing)) return null;
  if (billing?.comped) return DIRECTORY_COMPED_LABEL;
  return "Abonné";
}

/** Un accès offert compte comme abonnement actif, sans avantage de classement. */
export function directoryRankBoost(billing: { status?: string | null; comped?: boolean | null } | null | undefined): number {
  void billing;
  return 0;
}

export function testerInviteHref(token: string): string {
  return `/inscription?role=vendor&testeur=${encodeURIComponent(token)}`;
}

export function testerAccessPhase(input: {
  testerUntil: string | null;
  now?: Date;
}): "active" | "readonly" | "expired" {
  if (!input.testerUntil) return "expired";
  const now = (input.now ?? new Date()).getTime();
  const end = new Date(input.testerUntil).getTime();
  if (end > now) return "active";
  if (now < end + TESTER_READONLY_DAYS * 86_400_000) return "readonly";
  return "expired";
}

export function testerDaysLeft(testerUntil: string | null, now = new Date()): number | null {
  if (!testerUntil) return null;
  const left = new Date(testerUntil).getTime() - now.getTime();
  if (left <= 0) return 0;
  return Math.ceil(left / 86_400_000);
}

export function testerReminderDue(testerUntil: string | null, now = new Date()): boolean {
  const days = testerDaysLeft(testerUntil, now);
  return days !== null && days > 0 && days <= TESTER_REMINDER_DAYS;
}

export function testerBadgeText(testerUntil: string | null): string {
  const date = testerUntil
    ? new Date(testerUntil).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })
    : "";
  return date
    ? `Testeur · Studio gratuit jusqu'au ${date}, sans carte. ${TESTER_FOUNDERS_CLAUSE} Rien n'est prélevé automatiquement.`
    : `Testeur · Studio gratuit pendant 90 jours, sans carte. ${TESTER_FOUNDERS_CLAUSE}`;
}

export function lookupInviteMessage(reason: string | null | undefined): string {
  if (reason === "used") return "Ce lien d'invitation a déjà été utilisé.";
  if (reason === "expired") return "Ce lien d'invitation a expiré.";
  if (reason === "revoked") return "Ce lien d'invitation a été révoqué.";
  return "Ce lien d'invitation n'est pas valide.";
}

export const FEEDBACK_CATEGORIES = [
  { id: "bug", label: "Bug" },
  { id: "idee", label: "Idée" },
  { id: "design", label: "Design" },
  { id: "autre", label: "Autre" },
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]["id"];

export function isFeedbackCategory(value: string): value is FeedbackCategory {
  return FEEDBACK_CATEGORIES.some((item) => item.id === value);
}

export const FEEDBACK_SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;
export const FEEDBACK_SCREENSHOT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const FEEDBACK_MASK_HINT =
  "Merci de masquer les données personnelles de vos couples avant d'envoyer une capture.";

export function testerPlacesRemaining(taken: number, limit = TESTER_PLACE_LIMIT): number {
  return Math.max(0, limit - Math.max(0, Math.floor(taken)));
}

export function testerApplicationsClosed(taken: number, limit = TESTER_PLACE_LIMIT): boolean {
  return testerPlacesRemaining(taken, limit) <= 0;
}

export type TesterApplicationStatus = "nouvelle" | "invitee" | "refusee";

export function applicationPurgeDue(input: {
  status: TesterApplicationStatus | string;
  programEndsAt?: string;
  now?: Date;
}): boolean {
  if (input.status === "invitee") return false;
  if (input.status !== "refusee" && input.status !== "nouvelle") return false;
  const end = new Date(`${input.programEndsAt ?? TESTER_PROGRAM_ENDS_AT}T00:00:00.000Z`);
  const purgeAt = new Date(end);
  purgeAt.setUTCMonth(purgeAt.getUTCMonth() + TESTER_APPLICATION_RETENTION_MONTHS);
  return (input.now ?? new Date()).getTime() >= purgeAt.getTime();
}
