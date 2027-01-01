export const VAT_FRANCHISE_PREVIOUS_YEAR_EUROS = 37_500;
export const VAT_FRANCHISE_CURRENT_TOLERANCE_EUROS = 41_250;
export const MICRO_SERVICES_CEILING_EUROS = 83_600;
export const VAT_WARN_PERCENT = 80;

export type VatThresholdView = {
  previousYearEuros: number;
  currentYearEuros: number;
  basisEuros: number;
  thresholdEuros: number;
  toleranceEuros: number;
  microCeilingEuros: number;
  percent: number;
  tolerancePercent: number;
  warn: boolean;
  creationYear: boolean;
};

function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
}

/** Prorata d'un seuil, seulement l'année de création de l'activité. */
export function proratedVatAmount(fullEuros: number, createdAt: string, today: string): number {
  const year = Number(today.slice(0, 4));
  const createdYear = Number(createdAt.slice(0, 4));
  if (!year || createdYear !== year) return fullEuros;
  const start = Date.parse(`${createdAt.slice(0, 10)}T00:00:00Z`);
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);
  const from = Number.isNaN(start) ? yearStart : Math.max(start, yearStart);
  const activeDays = Math.max(0, (yearEnd - from) / 86_400_000);
  return Math.round((fullEuros * activeDays) / daysInYear(year));
}

/** Tolérance de l'année en cours, proratisée seulement l'année de création. */
export function proratedVatTolerance(createdAt: string, today: string): number {
  return proratedVatAmount(VAT_FRANCHISE_CURRENT_TOLERANCE_EUROS, createdAt, today);
}

export function vatThresholdView(input: {
  previousYearEuros: number;
  currentYearEuros: number;
  createdAt: string;
  today: string;
}): VatThresholdView {
  const previousYearEuros = Math.max(0, input.previousYearEuros);
  const currentYearEuros = Math.max(0, input.currentYearEuros);
  const creationYear = Number(input.createdAt.slice(0, 4)) === Number(input.today.slice(0, 4));
  const toleranceEuros = proratedVatTolerance(input.createdAt, input.today);
  const basisEuros = creationYear ? currentYearEuros : previousYearEuros;
  const percent = Math.round((basisEuros / VAT_FRANCHISE_PREVIOUS_YEAR_EUROS) * 100);
  const tolerancePercent = toleranceEuros > 0 ? Math.round((currentYearEuros / toleranceEuros) * 100) : 0;
  return {
    previousYearEuros,
    currentYearEuros,
    basisEuros,
    thresholdEuros: VAT_FRANCHISE_PREVIOUS_YEAR_EUROS,
    toleranceEuros,
    microCeilingEuros: MICRO_SERVICES_CEILING_EUROS,
    percent,
    tolerancePercent,
    warn: percent >= VAT_WARN_PERCENT || tolerancePercent >= VAT_WARN_PERCENT,
    creationYear,
  };
}
