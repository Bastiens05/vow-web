export function nextVendorWedding<T extends { id: string; wedding_date: string }>(
  weddings: T[],
  today: string,
): T | null {
  if (weddings.length === 0) return null;
  const upcoming = weddings
    .filter((wedding) => wedding.wedding_date >= today)
    .sort((a, b) => a.wedding_date.localeCompare(b.wedding_date));
  if (upcoming[0]) return upcoming[0];
  return [...weddings].sort((a, b) => b.wedding_date.localeCompare(a.wedding_date))[0] ?? null;
}
