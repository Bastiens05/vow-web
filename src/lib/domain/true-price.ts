/** Calculateur « Mon vrai prix ». Montants en centimes, taux en points de base. */

export const DEFAULT_SOCIAL_CHARGES_BPS = 2140; // 21,2 % micro-entreprise BNC + 0,2 % CFP
export const BNC_CHARGES_BPS = 2120;
export const CFP_CHARGES_BPS = 20;

export type TruePriceInputs = {
  desiredAnnualNetCents: number;
  socialChargesBps: number;
  annualFixedCostsCents: number;
  weddingsPerYear: number;
  variableAlbumCents: number;
  variableAssistantCents: number;
  variableLabCents: number;
  variablePackagingCents: number;
  variableShippingCents: number;
  variableTravelCents: number;
};

export type FormulaCompare = {
  id: string;
  title: string;
  priceCents: number;
  marginCents: number;
  tone: "green" | "orange" | "red";
};

export const EMPTY_TRUE_PRICE: TruePriceInputs = {
  desiredAnnualNetCents: 0,
  socialChargesBps: DEFAULT_SOCIAL_CHARGES_BPS,
  annualFixedCostsCents: 0,
  weddingsPerYear: 0,
  variableAlbumCents: 0,
  variableAssistantCents: 0,
  variableLabCents: 0,
  variablePackagingCents: 0,
  variableShippingCents: 0,
  variableTravelCents: 0,
};

export function variableCostsCents(input: TruePriceInputs): number {
  return (
    Math.max(0, input.variableAlbumCents) +
    Math.max(0, input.variableAssistantCents) +
    Math.max(0, input.variableLabCents) +
    Math.max(0, input.variablePackagingCents) +
    Math.max(0, input.variableShippingCents) +
    Math.max(0, input.variableTravelCents)
  );
}

/**
 * prix minimum par mariage =
 * (revenu net voulu ÷ (1 − taux de charges) + frais annuels) ÷ mariages par an
 * + coûts par mariage
 */
export function minimumWeddingPriceCents(input: TruePriceInputs): number | null {
  const weddings = Math.floor(input.weddingsPerYear);
  const rate = input.socialChargesBps / 10_000;
  if (!Number.isFinite(weddings) || weddings <= 0) return null;
  if (!Number.isFinite(rate) || rate < 0 || rate >= 1) return null;
  const net = Math.max(0, input.desiredAnnualNetCents);
  const fixed = Math.max(0, input.annualFixedCostsCents);
  const turnoverNeeded = net / (1 - rate) + fixed;
  return Math.round(turnoverNeeded / weddings + variableCostsCents(input));
}

export function formulaMarginCents(priceCents: number, variableCents: number): number {
  return priceCents - variableCents;
}

export function formulaTone(priceCents: number, minimumCents: number, variableCents: number): FormulaCompare["tone"] {
  const margin = formulaMarginCents(priceCents, variableCents);
  if (margin <= 0) return "red";
  if (priceCents >= minimumCents) return "green";
  return "orange";
}

export function compareFormulas(
  formulas: { id: string; title: string; priceCents: number }[],
  input: TruePriceInputs,
): { minimumCents: number | null; variableCents: number; rows: FormulaCompare[] } {
  const minimumCents = minimumWeddingPriceCents(input);
  const variableCents = variableCostsCents(input);
  const rows = formulas.map((formula) => ({
    id: formula.id,
    title: formula.title,
    priceCents: formula.priceCents,
    marginCents: formulaMarginCents(formula.priceCents, variableCents),
    tone: minimumCents == null ? "orange" : formulaTone(formula.priceCents, minimumCents, variableCents),
  }));
  return { minimumCents, variableCents, rows };
}

export function eurosToCents(value: string): number {
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!normalized) return 0;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function centsToEurosInput(cents: number): string {
  if (!cents) return "";
  return (cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

export function formatPriceEuros(cents: number): string {
  return `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })} €`;
}

export function bpsToPercentInput(bps: number): string {
  return (bps / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

export function percentToBps(value: string): number {
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return DEFAULT_SOCIAL_CHARGES_BPS;
  return Math.min(9999, Math.round(amount * 100));
}
