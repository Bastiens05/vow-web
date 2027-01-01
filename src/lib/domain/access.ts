export type AppRole = "vendor" | "couple";

export function canManageTimeline(role: AppRole | null): boolean {
  return role === "couple";
}

export function canInviteMembers(role: AppRole | null): boolean {
  return role === "vendor" || role === "couple";
}

export const COUPLE_WEDDING_COOKIE = "vow-couple-wedding";

export function coupleWeddings<T extends { memberRole: string; is_demo: boolean }>(weddings: T[]): T[] {
  return weddings.filter((wedding) => wedding.memberRole === "couple" && !wedding.is_demo);
}

export function preferredCoupleWedding<
  T extends { id: string; memberRole: string; created_by: string; is_demo: boolean; wedding_date?: string | null },
>(weddings: T[], userId: string, rememberedId?: string | null, today?: string): T | null {
  const mine = coupleWeddings(weddings);
  if (rememberedId) {
    const remembered = mine.find((wedding) => wedding.id === rememberedId);
    if (remembered) return remembered;
  }
  const day = today ?? "";
  const upcoming = mine
    .filter((wedding) => !wedding.wedding_date || !day || wedding.wedding_date >= day)
    .sort((a, b) => (a.wedding_date ?? "9999-12-31").localeCompare(b.wedding_date ?? "9999-12-31"));
  if (upcoming[0]) return upcoming[0];
  return mine.find((wedding) => wedding.created_by !== userId) ?? mine[0] ?? null;
}

export type DatedWedding = { weddingDate: string | null; isDemo?: boolean };

export function weddingStatus(input: {
  weddingDate: string | null;
  today: string;
  isDemo: boolean;
  couplePreview: boolean;
  coupleJoined: boolean;
}): string {
  if (input.isDemo) return input.couplePreview ? "Démo · essai mariés" : "Démo";
  if (!input.weddingDate) return input.coupleJoined ? "Date à fixer" : "Date à fixer · couple en attente";
  const when = input.weddingDate < input.today ? "Passé" : "À venir";
  if (!input.coupleJoined && input.weddingDate >= input.today) return `${when} · couple en attente`;
  return when;
}

export function partitionWeddings<T extends DatedWedding>(
  items: readonly T[],
  today: string,
): { upcoming: T[]; past: T[] } {
  const upcoming = items
    .filter((item) => !item.weddingDate || item.weddingDate >= today)
    .sort((a, b) => {
      if (Boolean(a.isDemo) !== Boolean(b.isDemo)) return a.isDemo ? 1 : -1;
      return (a.weddingDate ?? "9999-12-31").localeCompare(b.weddingDate ?? "9999-12-31");
    });
  const past = items
    .filter((item) => item.weddingDate !== null && item.weddingDate < today)
    .sort((a, b) => (b.weddingDate ?? "").localeCompare(a.weddingDate ?? ""));
  return { upcoming, past };
}
