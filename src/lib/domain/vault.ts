export const VAULT_CHECKLIST = [
  { kind: "identity", label: "Pièces d'identité" },
  { kind: "rib", label: "RIB" },
  { kind: "insurance", label: "Attestation d'assurance" },
  { kind: "contract", label: "Contrats" },
  { kind: "access", label: "Plan d'accès" },
  { kind: "address", label: "Justificatif de domicile" },
] as const;

/** Rubriques proposées aux mariés. Le RIB et l'assurance restent au coffre prestataire. */
export const COUPLE_VAULT_RUBRICS = [
  { kind: "identity", label: "Pièces d'identité" },
  { kind: "contract", label: "Contrats signés" },
  { kind: "access", label: "Plan d'accès" },
  { kind: "proof", label: "Justificatifs" },
] as const;

export type VaultKind = (typeof VAULT_CHECKLIST)[number]["kind"] | "proof" | "custom";

export function coupleVaultLabel(kind: string, fallback = ""): string {
  const rubric = COUPLE_VAULT_RUBRICS.find((item) => item.kind === kind);
  if (rubric) return rubric.label;
  if (kind === "address") return "Justificatifs";
  const legacy = VAULT_CHECKLIST.find((item) => item.kind === kind);
  if (legacy) return legacy.label;
  return fallback.trim() || "Autre pièce";
}

export function isCoupleVaultRubric(kind: string): boolean {
  return COUPLE_VAULT_RUBRICS.some((item) => item.kind === kind);
}
