import { describe, expect, it } from "vitest";
import { contractStatusLabel, contractVisibleToCouple, cycleStep, docusealConfigured, previewBlocksEmail } from "./contract-sign";

describe("cycle contrat", () => {
  it("n'expose le contrat au couple qu'après envoi", () => {
    expect(contractVisibleToCouple("draft")).toBe(false);
    expect(contractVisibleToCouple("sent")).toBe(true);
    expect(contractStatusLabel("draft")).toBe("Brouillon · à relire");
    expect(contractStatusLabel("partial", "couple")).toBe("Signature en cours");
  });

  it("enchaîne devis, contrat, acompte puis facture", () => {
    expect(cycleStep({ quoteStatus: "sent", contractStatus: null, depositIssued: false, depositPaid: false })).toBe("devis");
    expect(cycleStep({ quoteStatus: "accepted", contractStatus: "draft", depositIssued: false, depositPaid: false })).toBe("contrat");
    expect(cycleStep({ quoteStatus: "accepted", contractStatus: "signed", depositIssued: false, depositPaid: false })).toBe("acompte");
    expect(cycleStep({ quoteStatus: "accepted", contractStatus: "signed", depositIssued: true, depositPaid: true })).toBe("facture");
  });

  it("n'active DocuSeal que si la clé et l'URL sont présentes", () => {
    expect(docusealConfigured({ DOCUSEAL_API_KEY: "", DOCUSEAL_URL: "https://api.docuseal.com" })).toBe(false);
    expect(docusealConfigured({ DOCUSEAL_API_KEY: "k", DOCUSEAL_URL: "https://api.docuseal.eu" })).toBe(true);
  });

  it("bloque les e-mails en preview", () => {
    expect(previewBlocksEmail({ VERCEL_ENV: "preview" })).toBe(true);
    expect(previewBlocksEmail({ VERCEL_ENV: "production" })).toBe(false);
  });
});
