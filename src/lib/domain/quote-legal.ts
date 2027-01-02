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
  const text = copyrightAssignmentQuoteText();
  const lines = text.split("\n");
  const body = lines[0]?.startsWith("Cession de droits d'auteur") ? lines.slice(1).join("\n").trim() : text;
  return {
    title: "Cession de droits d'auteur",
    detail: body,
  };
}

export const IMAGE_RIGHTS_CLAUSE =
  "Le droit à l'image concerne les personnes photographiées. Le prestataire ne publie les photographies dans son portfolio, sur son site ou sur ses réseaux qu'avec l'accord du couple. Les droits d'usage des photographies sont ceux de la clause de cession ci-dessus.";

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
    const cession = copyrightAssignmentQuoteLine({ weddingDate: input.weddingDate, quoteLabel: input.quoteLabel });
    lines.push(`${cession.title}\n${cession.detail}`);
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

export function withContractRights(body: string, photographer: boolean): string {
  if (body.includes("durée légale de protection des droits patrimoniaux") && body.includes("droit à l'image")) return body;
  const cession = photographer ? copyrightAssignmentQuoteLine({ weddingDate: "", quoteLabel: "" }) : null;
  const rights = cession
    ? `${cession.title}\n${cession.detail}\n\nDroit à l'image et droits d'usage\n${IMAGE_RIGHTS_CLAUSE}`
    : `Droit à l'image et droits d'usage\n${IMAGE_RIGHTS_CLAUSE}`;
  return `${body.trim()}\n\n${rights}`;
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
