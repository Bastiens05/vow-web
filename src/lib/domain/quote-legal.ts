import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WITHDRAWAL_FORM } from "@/lib/domain/legal-docs";
import { CANCELLATION_CLAUSE, WITHDRAWAL_NOTICE, WITHDRAWAL_WAIVER_LABEL } from "@/lib/domain/quote-legal-copy";
import { vatMentionForRegime } from "@/lib/domain/quote-lines";

export const DEPOSIT_WORD = "acompte";
export { CANCELLATION_CLAUSE, WITHDRAWAL_NOTICE, WITHDRAWAL_WAIVER_LABEL };

export function copyrightAssignmentQuoteText(): string {
  return readFileSync(join(process.cwd(), "src/content/cession-droits-devis.md"), "utf8").trim();
}

export function copyrightAssignmentQuoteLine(input: { weddingDate: string; quoteLabel: string }): {
  title: string;
  detail: string;
} {
  return {
    title: "Cession de droits d'auteur",
    detail: `Cession de droits d'auteur — usage privé et familial, mariage du ${input.weddingDate}, selon devis n° ${input.quoteLabel} — incluse dans le prix du reportage.\n${copyrightAssignmentQuoteText()}`,
  };
}

export function quoteLegalMentions(input: {
  validUntil: string;
  vatExempt: boolean;
  vatRate: number;
  vatMention: "cibs" | "cgi";
  includeCopyright: boolean;
  weddingDate: string;
  quoteLabel: string;
}): string[] {
  const lines = [
    `Devis valable jusqu'au ${input.validUntil}.`,
    vatMentionForRegime({ vatExempt: input.vatExempt, vatRate: input.vatRate, mention: input.vatMention }),
  ];
  if (input.includeCopyright) {
    lines.push(copyrightAssignmentQuoteLine({ weddingDate: input.weddingDate, quoteLabel: input.quoteLabel }).detail);
  }
  lines.push(WITHDRAWAL_NOTICE);
  return lines;
}

export function contractAnnexes(): string {
  return ["Annexe — Formulaire type de rétractation", WITHDRAWAL_FORM, "", "Annexe — Annulation", CANCELLATION_CLAUSE].join("\n");
}

export function mentionsArrhes(text: string): boolean {
  return /\barrhes\b/i.test(text) && !/n'est pas des arrhes|distinct des arrhes|pas d'arrhes|ne s'agit pas d'arrhes/i.test(text);
}

export function assertDepositWording(text: string): void {
  if (/\barrhes\b/i.test(text) && !/pas des arrhes|distinct des arrhes|pas d'arrhes|ne s'agit pas d'arrhes/i.test(text)) {
    throw new Error("Le texte appelle l'acompte des arrhes.");
  }
}
