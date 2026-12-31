export const REVIEW_FLAG_REASONS = [
  { id: "abuse", label: "Propos injurieux ou diffamatoires" },
  { id: "personal_data", label: "Données personnelles" },
  { id: "off_topic", label: "Hors sujet" },
  { id: "suspected_fake", label: "Faux avis présumé" },
] as const;

export type ReviewFlagReason = (typeof REVIEW_FLAG_REASONS)[number]["id"];

export const REVIEW_VERIFICATION =
  "Avis vérifié : déposé par un couple client du mariage via Ringlink";

export function isReviewFlagReason(value: string): value is ReviewFlagReason {
  return REVIEW_FLAG_REASONS.some((reason) => reason.id === value);
}

export function reviewFlagLabel(value: string | null | undefined): string {
  return REVIEW_FLAG_REASONS.find((reason) => reason.id === value)?.label ?? "Signalement";
}

export function reviewIsPublic(status: string): boolean {
  return status === "published" || status === "flagged";
}
