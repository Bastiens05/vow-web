export const CONTRACT_STATUSES = ["draft", "sent", "partial", "signed", "cancelled"] as const;
export type WeddingContractStatus = (typeof CONTRACT_STATUSES)[number];

export function contractStatusLabel(status: string, audience: "vendor" | "couple" = "vendor"): string {
  if (status === "draft") return audience === "vendor" ? "Brouillon · à relire" : "En préparation";
  if (status === "sent") return "À signer";
  if (status === "partial") return "Signature en cours";
  if (status === "signed") return "Signé";
  if (status === "cancelled") return "Annulé";
  return "En cours";
}

export function contractVisibleToCouple(status: string): boolean {
  return status === "sent" || status === "partial" || status === "signed";
}

export function requiredSignerRoles(coupleUserIds: readonly string[]): { role: "vendor" | "couple"; userId: string }[] {
  return coupleUserIds.map((userId) => ({ role: "couple" as const, userId }));
}

export function cycleStep(input: {
  quoteStatus: string;
  contractStatus: string | null;
  depositIssued: boolean;
  depositPaid: boolean;
}): "devis" | "contrat" | "acompte" | "facture" | "termine" {
  if (input.quoteStatus !== "accepted" && input.quoteStatus !== "signed" && input.quoteStatus !== "invoiced") return "devis";
  if (input.contractStatus !== "signed") return "contrat";
  if (!input.depositIssued || !input.depositPaid) return "acompte";
  if (input.quoteStatus !== "invoiced") return "facture";
  return "termine";
}

export function docusealConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.DOCUSEAL_API_KEY?.trim() && env.DOCUSEAL_URL?.trim());
}

export function previewBlocksEmail(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV === "preview";
}
