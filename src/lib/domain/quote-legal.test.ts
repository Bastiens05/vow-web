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
    expect(copyrightAssignmentQuoteLine({ weddingDate: "12 juin 2027", quoteLabel: "D-2027-001" }).detail).toContain(
      "incluse dans le prix du reportage",
    );
  });

  it("joint le formulaire de rétractation et la clause d'annulation", () => {
    const annex = contractAnnexes();
    expect(annex).toContain(WITHDRAWAL_FORM.slice(0, 40));
    expect(annex).toContain("Annulation par le couple");
    expect(annex).toContain("Annulation par le prestataire");
    expect(annex).toContain("acompte");
    expect(WITHDRAWAL_NOTICE).toContain("14 jours");
    expect(WITHDRAWAL_WAIVER_LABEL).toContain("avant la fin du délai");
    expect(CANCELLATION_CLAUSE).toContain("remboursement intégral");
  });

  it("interdit d'appeler l'acompte des arrhes", () => {
    expect(() => assertDepositWording("Acompte de 30 % à la signature")).not.toThrow();
    expect(() => assertDepositWording("L'acompte n'est pas des arrhes")).not.toThrow();
    expect(() => assertDepositWording("Versement d'arrhes à la commande")).toThrow(/arrhes/);
    const sources = [
      "src/lib/domain/quote-legal.ts",
      "src/lib/domain/contract-merge.ts",
      "src/app/api/quotes/[id]/pdf/route.ts",
    ];
    for (const file of sources) {
      const text = readFileSync(file, "utf8");
      if (/\barrhes\b/i.test(text)) {
        expect(text).toMatch(/pas des arrhes|distinct des arrhes|pas d['’]arrhes|ne s['’]agit pas d['’]arrhes/i);
      }
    }
  });
});
