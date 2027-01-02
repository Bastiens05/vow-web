export const FOLLOWUP_KINDS = ["deposit_unpaid", "balance_d30", "questionnaire_m3", "gallery_expiry"] as const;
export type FollowupKind = (typeof FOLLOWUP_KINDS)[number];

export type FollowupSetting = {
  kind: FollowupKind;
  enabled: boolean;
  delayDays: number;
  subject: string;
  body: string;
  confirmedAt: string | null;
};

export const FOLLOWUP_LABELS: Record<FollowupKind, string> = {
  deposit_unpaid: "Acompte non payé",
  balance_d30: "Solde à J-30 du mariage",
  questionnaire_m3: "Questionnaire du jour J à M-3",
  gallery_expiry: "Galerie avant expiration",
};

export const DEFAULT_FOLLOWUPS: Record<FollowupKind, Omit<FollowupSetting, "kind" | "enabled" | "confirmedAt">> = {
  deposit_unpaid: {
    delayDays: 3,
    subject: "Acompte en attente",
    body: "L'acompte de votre mariage n'est pas encore réglé. Vous pouvez le retrouver dans votre espace.",
  },
  balance_d30: {
    delayDays: 0,
    subject: "Solde à régler avant le mariage",
    body: "Le solde de votre prestation arrive à échéance un mois avant le mariage. Le détail est dans votre espace.",
  },
  questionnaire_m3: {
    delayDays: 0,
    subject: "Questionnaire du jour J",
    body: "Merci de compléter le questionnaire du jour J. Vos réponses aident à préparer la journée.",
  },
  gallery_expiry: {
    delayDays: 7,
    subject: "Votre galerie arrive à expiration",
    body: "Votre galerie sera bientôt fermée. Téléchargez vos photos tant que le lien est ouvert.",
  },
};

export function isFollowupKind(value: string): value is FollowupKind {
  return (FOLLOWUP_KINDS as readonly string[]).includes(value);
}

export function defaultFollowupSettings(): FollowupSetting[] {
  return FOLLOWUP_KINDS.map((kind) => ({
    kind,
    enabled: false,
    confirmedAt: null,
    ...DEFAULT_FOLLOWUPS[kind],
  }));
}

export function followupCanSend(setting: FollowupSetting): boolean {
  return setting.enabled && Boolean(setting.confirmedAt);
}

export function followupPreview(setting: FollowupSetting, couple = "Léa & Hugo"): { subject: string; body: string } {
  return {
    subject: setting.subject.replaceAll("{couple}", couple),
    body: setting.body.replaceAll("{couple}", couple),
  };
}

export function followupEventKey(kind: FollowupKind, weddingId: string, stamp: string): string {
  return `${kind}:${weddingId}:${stamp}`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function addMonths(iso: string, months: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function depositFollowupDue(dueOn: string, delayDays: number, today: string): boolean {
  return today >= addDays(dueOn, delayDays);
}

export function balanceFollowupDue(weddingDate: string, delayDays: number, today: string): boolean {
  return today >= addDays(weddingDate, -30 + delayDays) && today < weddingDate;
}

export function questionnaireFollowupDue(weddingDate: string, delayDays: number, today: string): boolean {
  return today >= addDays(addMonths(weddingDate, -3), delayDays) && today < weddingDate;
}

export function galleryExpiryFollowupDue(expiresAt: string, delayDays: number, today: string): boolean {
  const expiry = expiresAt.slice(0, 10);
  return today >= addDays(expiry, -delayDays) && today < expiry;
}
