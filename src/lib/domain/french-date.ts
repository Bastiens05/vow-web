/** Shows a stored ISO date as jj/mm/aaaa. Other text is left as typed. */
export function isoToFrench(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** Inserts the slashes while the person types or pastes 12052027. */
export function formatFrenchDateInput(raw: string): string {
  const trimmed = raw.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (iso) return `${iso[3].padStart(2, "0")}/${iso[2].padStart(2, "0")}/${iso[1]}`;
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function realIso(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1000) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Accepts jj/mm/aaaa, 12052027, a paste with separators, and an ISO date. */
export function frenchDateToIso(input: string): string | null {
  const trimmed = input.trim();
  const french = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})$/.exec(trimmed);
  if (french) return realIso(Number(french[3]), Number(french[2]), Number(french[1]));
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (iso) return realIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const digits = trimmed.replace(/\s/g, "");
  if (/^\d{8}$/.test(digits)) return realIso(Number(digits.slice(4)), Number(digits.slice(2, 4)), Number(digits.slice(0, 2)));
  return null;
}

/** A wedding date is real, not in the past, and within fifteen years. */
export function weddingDateMessage(value: string, today: string): string | null {
  const iso = frenchDateToIso(value);
  if (!iso) return "Indiquez une date réelle au format jj/mm/aaaa.";
  if (iso < today) return "La date du mariage doit être aujourd'hui ou plus tard.";
  const limit = `${Number(today.slice(0, 4)) + 15}${today.slice(4)}`;
  if (iso > limit) return "Choisissez une date dans les quinze prochaines années.";
  return null;
}
