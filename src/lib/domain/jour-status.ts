import type { StepPhase } from "@/lib/domain/day";

export type JourTone = "en-cours" | "a-venir" | "termine";

export function jourBadge(input: {
  phase: StepPhase;
  weddingDay: boolean;
  daysLeft: number | null;
}): { label: "En cours" | "À l'heure" | "À venir" | "Terminé"; tone: JourTone } {
  if (input.daysLeft !== null && input.daysLeft < 0) return { label: "Terminé", tone: "termine" };
  if (!input.weddingDay || input.phase === "planned" || input.phase === "upcoming") {
    return { label: "À venir", tone: "a-venir" };
  }
  if (input.phase === "past") return { label: "Terminé", tone: "termine" };
  return { label: "En cours", tone: "en-cours" };
}
