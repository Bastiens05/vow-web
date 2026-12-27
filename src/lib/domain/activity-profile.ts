import { isUrssafNature, type UrssafNature } from "./urssaf";

export const LEGAL_STATUSES = ["auto_entreprise", "societe"] as const;
export type LegalStatus = (typeof LEGAL_STATUSES)[number];

export type ActivityProfile = {
  legalStatus: LegalStatus;
  urssafNature: UrssafNature;
  vatFranchise: boolean;
  hasAccountant: boolean;
};

export function isLegalStatus(value: string): value is LegalStatus {
  return value === "auto_entreprise" || value === "societe";
}

export function legalStatusLabel(status: LegalStatus): string {
  return status === "auto_entreprise" ? "Auto-entreprise" : "Société";
}

export function readActivityProfile(input: {
  legalStatus: string;
  urssafNature: string;
  vatFranchise: string;
  hasAccountant: string;
}): ActivityProfile | null {
  if (!isLegalStatus(input.legalStatus) || !isUrssafNature(input.urssafNature)) return null;
  if (input.vatFranchise !== "oui" && input.vatFranchise !== "non") return null;
  if (input.hasAccountant !== "oui" && input.hasAccountant !== "non") return null;
  return {
    legalStatus: input.legalStatus,
    urssafNature: input.urssafNature,
    vatFranchise: input.vatFranchise === "oui",
    hasAccountant: input.hasAccountant === "oui",
  };
}

export function activityProfileReady(profile: ActivityProfile | null): profile is ActivityProfile {
  return profile !== null;
}
