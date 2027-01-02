const OPTIONAL_BILLING_COLUMNS = ["billing_interval", "current_period_end", "cancel_at_period_end", "cancel_at", "switch_offer_until"] as const;

/** Ne retire que les colonnes citées par l'erreur. Une colonne absente ne doit pas bloquer les autres. */
export function stripMissingBillingColumns<T extends object>(patch: T, message: string): T | null {
  const missing = OPTIONAL_BILLING_COLUMNS.filter((column) => message.includes(column));
  if (missing.length === 0) return null;
  const rest = { ...patch } as T & Record<string, unknown>;
  for (const column of missing) delete rest[column];
  return rest;
}
