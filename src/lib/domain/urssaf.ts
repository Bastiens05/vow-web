export const URSSAF_RATES_2026 = {
  marchandises: { label: "Vente de marchandises", rate: 0.123 },
  prestations: { label: "Prestations de services commerciales ou artisanales", rate: 0.212 },
  liberal: { label: "Professions libérales non réglementées", rate: 0.256 },
} as const;

export type UrssafNature = keyof typeof URSSAF_RATES_2026;
export type UrssafPeriod = "mensuel" | "trimestriel";

export function isUrssafNature(value: string): value is UrssafNature {
  return value === "marchandises" || value === "prestations" || value === "liberal";
}

export function urssafContribution(collectedEuros: number, nature: UrssafNature): {
  collectedEuros: number;
  rate: number;
  contributionEuros: number;
} {
  const collected = Math.max(0, Math.round(collectedEuros * 100) / 100);
  const rate = URSSAF_RATES_2026[nature].rate;
  return {
    collectedEuros: collected,
    rate,
    contributionEuros: Math.round(collected * rate * 100) / 100,
  };
}
