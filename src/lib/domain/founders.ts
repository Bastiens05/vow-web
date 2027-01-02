export const FOUNDERS_LIMIT = 20;
export const FOUNDERS_PERCENT = 30;
export const FOUNDERS_COUPON_ID = "ringlink_fondateurs_30";
export const FOUNDERS_OPENING_NOTE = "Tarif fondateurs (−30 % à vie) réservé aux 20 testeurs du programme";
export const FOUNDERS_UNPAID_GRACE_DAYS = 30;

export function founderCheckoutEligible(input: {
  betaTester?: boolean | null;
  discountPercent?: number | null;
  forfeited?: boolean | null;
  seatsOpen?: boolean | null;
}): boolean {
  if (input.forfeited) return false;
  if (input.discountPercent === 30) return true;
  return Boolean(input.betaTester) && Boolean(input.seatsOpen);
}

export type FoundersOffer = {
  limit: number;
  taken: number;
  remaining: number;
  open: boolean;
  percent: number;
};

export type FounderSeat = {
  vendorId: string;
  releasedAt?: string | null;
};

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

/** Affiché seulement tant qu'il reste au moins une place. */
export function foundersPlacesLabel(remaining: number): string | null {
  const safe = Number.isFinite(remaining) ? Math.max(0, Math.floor(remaining)) : 0;
  if (safe <= 0) return null;
  return `Plus que ${safe} place${safe > 1 ? "s" : ""} fondateurs`;
}

export function founderPlacesTaken(seats: FounderSeat[]): number {
  return seats.filter((seat) => !seat.releasedAt).length;
}

export function founderSeatHeld(seats: FounderSeat[], vendorId: string): boolean {
  return seats.some((seat) => seat.vendorId === vendorId && !seat.releasedAt);
}

/**
 * Attribution atomique d'une place fondateur.
 * Une place déjà prise est conservée. Au-delà de 20, la demande est refusée.
 */
export function claimFounderSeat(
  seats: FounderSeat[],
  vendorId: string,
  limit = FOUNDERS_LIMIT,
): { claimed: boolean; seats: FounderSeat[] } {
  if (founderSeatHeld(seats, vendorId)) return { claimed: true, seats };
  if (founderPlacesTaken(seats) >= limit) return { claimed: false, seats };
  return { claimed: true, seats: [...seats, { vendorId, releasedAt: null }] };
}

export function releaseFounderSeat(seats: FounderSeat[], vendorId: string, releasedAt: string): FounderSeat[] {
  return seats.map((seat) => (seat.vendorId === vendorId && !seat.releasedAt ? { ...seat, releasedAt } : seat));
}

export function founderDiscountLostAfterUnpaid(unpaidSince: string | null, now = new Date()): boolean {
  if (!unpaidSince) return false;
  const started = new Date(unpaidSince).getTime();
  if (!Number.isFinite(started)) return false;
  return now.getTime() - started >= FOUNDERS_UNPAID_GRACE_DAYS * 86_400_000;
}

export function checkoutGetsFoundersCoupon(input: {
  foundersOpen: boolean;
  alreadyFounder: boolean;
  forfeited: boolean;
}): boolean {
  if (input.forfeited) return false;
  if (input.alreadyFounder) return true;
  return input.foundersOpen;
}
