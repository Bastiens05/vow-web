export const AI_BUDGET_REACHED = "L'assistant a atteint le plafond du mois.";

export function aiMonthlyBudgetCents(env: Record<string, string | undefined> = process.env): number {
  const raw = env.AI_MONTHLY_BUDGET_EUR?.trim() || "10";
  const euros = Number(raw.replace(",", "."));
  if (!Number.isFinite(euros) || euros <= 0) return 1000;
  return Math.round(euros * 100);
}

/** Estimation prudente, en centimes, à partir des jetons réellement consommés. */
export function estimateAiCostCents(inputTokens: number, outputTokens: number): number {
  const input = Math.max(0, inputTokens);
  const output = Math.max(0, outputTokens);
  const euros = (input * 0.1 + output * 0.4) / 1_000_000;
  return Math.max(1, Math.ceil(euros * 100));
}

export function aiBudgetExceeded(spentCents: number, budgetCents: number): boolean {
  return spentCents >= budgetCents;
}
