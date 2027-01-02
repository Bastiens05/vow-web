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
  void input;
  return {
    title: "Cession de droits d'auteur",
    detail: copyrightAssignmentQuoteText(),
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

export type WithdrawalVendor = {
  name?: string | null;
  address?: string | null;
  email?: string | null;
};

export function withdrawalFormFor(vendor: WithdrawalVendor = {}): string {
  const name = vendor.name?.trim() || "Prestataire";
  const address = vendor.address?.trim() || "adresse communiquée sur demande";
  const email = vendor.email?.trim() || "e-mail communiqué sur demande";
  return WITHDRAWAL_FORM.replaceAll("{{prestataire}}", name).replaceAll("{{adresse}}", address).replaceAll("{{email}}", email);
}

export function fillWithdrawalPlaceholders(body: string, vendor: WithdrawalVendor): string {
  const filled = withdrawalFormFor(vendor);
  const attention = filled.split("\n").find((line) => line.startsWith("À l'attention de")) ?? "";
  return body
    .replaceAll("[nom du prestataire]", vendor.name?.trim() || "Prestataire")
    .replaceAll("[adresse]", vendor.address?.trim() || "adresse communiquée sur demande")
    .replaceAll("[e-mail]", vendor.email?.trim() || "e-mail communiqué sur demande")
    .replace(/À l'attention de \{\{prestataire\}\}, \{\{adresse\}\}, \{\{email\}\} :/g, attention);
}

export function contractAnnexes(vendor: WithdrawalVendor = {}): string {
  return ["Annexe — Formulaire type de rétractation", withdrawalFormFor(vendor), "", "Annexe — Annulation", CANCELLATION_CLAUSE].join("\n");
}

export function mentionsArrhes(text: string): boolean {
  return /\barrhes\b/i.test(text);
}

export function assertDepositWording(text: string): void {
  if (/\barrhes\b/i.test(text)) {
    throw new Error("Le texte ne doit pas employer le mot arrhes.");
  }
}
