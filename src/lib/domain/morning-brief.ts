export type BriefLine = { id: string; text: string; href: string };

export type MorningBriefInput = {
  today: string;
  overdueInvoices: number;
  overdueDeposits: number;
  waitingRequests: number;
  quotesWaiting: number;
  nextWedding: { id: string; title: string; date: string; days: number } | null;
  contentThisWeek: number;
};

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
      href: "/dossiers",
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
