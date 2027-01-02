/** La place se prend après que le statut actif est enregistré. Un second appel reste sans effet. */
export function shouldClaimFounderSeat(input: {
  status: string | null | undefined;
  comped?: boolean | null;
  forfeited?: boolean | null;
  betaTester?: boolean | null;
  discountPercent?: number | null;
  foundersCoupon?: boolean | null;
}): boolean {
  if (input.status !== "active") return false;
  if (input.comped || input.forfeited) return false;
  return input.discountPercent === 30 || Boolean(input.betaTester) || Boolean(input.foundersCoupon);
}
