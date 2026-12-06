/** Où mène l'onglet Messages : toujours la liste, jamais la discussion ouverte. */
export function messagesListHref(input: {
  role: "vendor" | "couple" | null;
  actingAsCouple: boolean;
  primaryWeddingId: string | null;
  openedWeddingId: string | null;
}): string {
  const couple = input.role === "couple" || input.actingAsCouple;
  if (couple) {
    const id = input.primaryWeddingId ?? input.openedWeddingId;
    return id ? `/mariage/${id}/messages` : "/messages";
  }
  return "/messages";
}

/** La flèche d'une discussion revient à cette liste. */
export function threadBackHref(input: {
  role: "vendor" | "couple" | null;
  actingAsCouple: boolean;
  weddingId: string;
}): string {
  return messagesListHref({
    role: input.role,
    actingAsCouple: input.actingAsCouple,
    primaryWeddingId: input.role === "couple" || input.actingAsCouple ? input.weddingId : null,
    openedWeddingId: input.weddingId,
  });
}

/** Même chemin avec une query : le lien doit remplacer l'URL, pas garder le fil. */
export function messagesTabShouldReplace(pathname: string, search: string, href: string): boolean {
  if (!search) return false;
  const path = href.split("?")[0] ?? href;
  return pathname === path;
}
