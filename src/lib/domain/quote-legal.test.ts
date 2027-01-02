import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WITHDRAWAL_FORM } from "./legal-docs";
import {
  CANCELLATION_CLAUSE,
  WITHDRAWAL_NOTICE,
  WITHDRAWAL_WAIVER_LABEL,
  assertDepositWording,
  contractAnnexes,
  copyrightAssignmentQuoteLine,
  copyrightAssignmentQuoteText,
  quoteLegalMentions,
} from "./quote-legal";

describe("mentions légales du devis et du contrat", () => {
  it("porte la validité, la franchise CGI et la ligne de cession", () => {
    const mentions = quoteLegalMentions({
      validUntil: "02/02/2027",
      vatExempt: true,
      vatRate: 0,
      vatMention: "cgi",
      includeCopyright: true,
      weddingDate: "12 juin 2027",
      quoteLabel: "D-2027-001",
    });
    expect(mentions.join("\n")).toContain("valable jusqu'au 02/02/2027");
    expect(mentions.join("\n")).toContain("293 B du CGI");
    expect(mentions.join("\n")).toContain("Cession de droits d'auteur");
    expect(copyrightAssignmentQuoteText()).toBe(readFileSync("src/content/cession-droits-devis.md", "utf8").trim());
    expect(copyrightAssignmentQuoteLine({ weddingDate: "12 juin 2027", quoteLabel: "D-2027-001" }).detail).toBe(
      copyrightAssignmentQuoteText(),
    );
    expect(copyrightAssignmentQuoteLine({ weddingDate: "12 juin 2027", quoteLabel: "D-2027-001" }).detail).toContain(
      "usage privé inclus",
    );
    expect(copyrightAssignmentQuoteText()).toContain("extensions de droits sont facturées");
  });

  it("joint le formulaire de rétractation et la clause d'annulation", () => {
    const annex = contractAnnexes({ name: "Atelier Lumière", address: "8 rue des Acacias", email: "bonjour@atelier.fr" });
    expect(annex).toContain("Atelier Lumière");
    expect(annex).toContain("8 rue des Acacias");
    expect(annex).toContain("bonjour@atelier.fr");
    expect(annex).not.toContain("[nom du prestataire]");
    expect(annex).not.toContain("{{prestataire}}");
    expect(WITHDRAWAL_FORM.slice(0, 24)).toContain("Formulaire");
    expect(annex).toContain("Annulation par le couple");
    expect(annex).toContain("Annulation par le prestataire");
    expect(annex).toContain("acompte");
    expect(WITHDRAWAL_NOTICE).toContain("14 jours");
    expect(WITHDRAWAL_WAIVER_LABEL).toContain("avant la fin du délai");
    expect(CANCELLATION_CLAUSE).toContain("remboursement intégral");
  });

  it("n'emploie jamais le mot arrhes", () => {
    expect(() => assertDepositWording("Acompte de 30 % à la signature")).not.toThrow();
    expect(() => assertDepositWording("Versement d'arrhes à la commande")).toThrow(/arrhes/);
    const sources = [
      "src/lib/domain/quote-legal-copy.ts",
      "src/lib/domain/legal-docs.ts",
      "src/lib/domain/contract-merge.ts",
      "src/content/cession-droits-devis.md",
      "src/app/api/quotes/[id]/pdf/route.ts",
      "src/app/api/invoices/[id]/pdf/route.ts",
    ];
    for (const file of sources) {
      expect(readFileSync(file, "utf8")).not.toMatch(/\barrhes\b/i);
    }
  });
});
