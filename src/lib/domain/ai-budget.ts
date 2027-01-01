export const AI_BUDGET_REACHED = "L'assistant a atteint le plafond du mois.";

export type AiPriceModel = "flash" | "flash-lite";

const MODEL_PRICE_USD_PER_MILLION: Record<AiPriceModel, { input: number; output: number }> = {
  flash: { input: 0.3, output: 2.5 },
  "flash-lite": { input: 0.1, output: 0.4 },
};

export function aiMonthlyBudgetCents(env: Record<string, string | undefined> = process.env): number {
  const raw = env.AI_MONTHLY_BUDGET_EUR?.trim() || "5";
  const euros = Number(raw.replace(",", "."));
  if (!Number.isFinite(euros) || euros <= 0) return 500;
  return Math.round(euros * 100);
}

export function aiPriceModel(model: string): AiPriceModel {
  return model.includes("flash-lite") ? "flash-lite" : "flash";
}

/** Estimation prudente, en centimes, à partir des jetons réellement consommés et du tarif du modèle. */
export function estimateAiCostCents(inputTokens: number, outputTokens: number, model: AiPriceModel = "flash-lite"): number {
  const input = Math.max(0, inputTokens);
  const output = Math.max(0, outputTokens);
  const price = MODEL_PRICE_USD_PER_MILLION[model];
  const euros = (input * price.input + output * price.output) / 1_000_000;
  return Math.max(1, Math.ceil(euros * 100));
}

export function aiBudgetExceeded(spentCents: number, budgetCents: number): boolean {
  return spentCents >= budgetCents;
}
