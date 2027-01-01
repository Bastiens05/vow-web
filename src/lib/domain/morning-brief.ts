export type BriefLine = { id: string; text: string; href: string };

export type MorningBriefInput = {
  today: string;
  overdueInvoices: number;
  overdueDeposits: number;
  waitingRequests: number;
  quotesWaiting: number;
  quoteHref?: string;
  nextWedding: { id: string; title: string; date: string; days: number } | null;
  contentThisWeek: number;
};

const CLOSED_QUOTE_STATUSES = new Set(["draft", "accepted", "signed", "declined", "refused", "expired", "invoiced"]);

/** Un devis attend une signature seulement s'il a été envoyé et que son mariage existe encore. */
export function quoteAwaitsCoupleSignature(
  quote: { status: string; wedding_id: string | null },
  weddingIds: ReadonlySet<string>,
): boolean {
  if (!quote.wedding_id || !weddingIds.has(quote.wedding_id)) return false;
  if (CLOSED_QUOTE_STATUSES.has(quote.status)) return false;
  return quote.status === "sent";
}

export function quoteDossierHref(weddingId: string, quoteId: string): string {
  return `/dossiers?mariage=${encodeURIComponent(weddingId)}&devis=${encodeURIComponent(quoteId)}`;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

/** Trois à cinq lignes, uniquement à partir des compteurs fournis. Aucun modèle. */
export function morningBriefLines(input: MorningBriefInput): BriefLine[] {
  const lines: BriefLine[] = [];
  const chase = input.overdueInvoices + input.overdueDeposits;
  if (chase > 0) {
    lines.push({
      id: "paiements",
      text: `${plural(chase, "paiement à relancer", "paiements à relancer")}`,
      href: "/dossiers",
    });
  }
  if (input.waitingRequests > 0) {
    lines.push({
      id: "demandes",
      text: plural(input.waitingRequests, "demande attend une réponse", "demandes attendent une réponse"),
      href: "/messages",
    });
  }
  if (input.quotesWaiting > 0) {
    lines.push({
      id: "devis",
      text: plural(input.quotesWaiting, "devis attend une signature", "devis attendent une signature"),
      href: input.quoteHref || "/dossiers",
    });
  }
  if (input.nextWedding && input.nextWedding.days >= 0 && input.nextWedding.days <= 14) {
    lines.push({
      id: "mariage",
      text: `Prochain mariage dans ${input.nextWedding.days} jour${input.nextWedding.days > 1 ? "s" : ""} · ${input.nextWedding.title}`,
      href: `/mariage/${input.nextWedding.id}`,
    });
  }
  if (input.contentThisWeek > 0) {
    lines.push({
      id: "contenu",
      text: plural(input.contentThisWeek, "contenu à publier cette semaine", "contenus à publier cette semaine"),
      href: "/marketing?vue=publications",
    });
  }
  return lines.slice(0, 5);
}

export function daysBetween(today: string, date: string): number {
  const start = Date.parse(`${today}T00:00:00Z`);
  const end = Date.parse(`${date}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}
