import { isUrssafNature, type UrssafNature } from "./urssaf";

export const LEGAL_STATUSES = ["auto_entreprise", "ei_reel", "eurl", "sasu", "sarl", "sas", "societe", "autre"] as const;
export type LegalStatus = (typeof LEGAL_STATUSES)[number];

export const LEGAL_STATUS_OPTIONS: readonly (readonly [LegalStatus, string])[] = [
  ["auto_entreprise", "EI micro-entrepreneur"],
  ["ei_reel", "EI au réel"],
  ["eurl", "EURL"],
  ["sasu", "SASU"],
  ["sarl", "SARL"],
  ["sas", "SAS"],
  ["autre", "Autre"],
];

export type ActivityProfile = {
  legalStatus: LegalStatus;
  urssafNature: UrssafNature;
  vatFranchise: boolean;
  hasAccountant: boolean;
};

export function isLegalStatus(value: string): value is LegalStatus {
  return (LEGAL_STATUSES as readonly string[]).includes(value);
}

export function legalStatusLabel(status: LegalStatus): string {
  return LEGAL_STATUS_OPTIONS.find(([id]) => id === status)?.[1] ?? (status === "societe" ? "Société" : status);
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
