export const FOUNDERS_LIMIT = 20;
export const FOUNDERS_PERCENT = 30;
export const FOUNDERS_COUPON_ID = "ringlink_fondateurs_30";
export const FOUNDERS_OPENING_NOTE = "Tarif fondateurs (−30 % à vie, 20 premières places) à l'ouverture du paiement";

export type FoundersOffer = {
  limit: number;
  taken: number;
  remaining: number;
  open: boolean;
  percent: number;
};

/** Places déjà prises, y compris celles réservées aux testeurs tant qu'ils n'ont pas souscrit. */
export function foundersTakenWithTesterReserve(paying: number, reservedTesters: number): number {
  const paid = Number.isFinite(paying) ? Math.max(0, Math.floor(paying)) : 0;
  const reserved = Number.isFinite(reservedTesters) ? Math.max(0, Math.floor(reservedTesters)) : 0;
  return paid + reserved;
}

export function foundersOffer(taken: number, limit = FOUNDERS_LIMIT): FoundersOffer {
  const safeTaken = Number.isFinite(taken) ? Math.max(0, Math.floor(taken)) : 0;
  const remaining = Math.max(0, limit - safeTaken);
  return {
    limit,
    taken: Math.min(safeTaken, limit),
    remaining,
    open: remaining > 0,
    percent: FOUNDERS_PERCENT,
  };
}

export function foundersPriceCents(cents: number, open: boolean): number {
  if (!open) return cents;
  return Math.floor((cents * (100 - FOUNDERS_PERCENT)) / 100);
}

export function formatPriceEuros(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  if (rest === 0) return `${euros} €`;
  return `${euros},${String(rest).padStart(2, "0")} €`;
}
