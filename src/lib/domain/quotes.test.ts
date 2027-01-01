import { describe, expect, it } from "vitest";
import { quoteAcceptedForBilling, quoteCanBeSent, quoteDossierSummary, quoteStatusLabel } from "./quotes";

describe("statuts de devis", () => {
  it("affiche les statuts en français", () => {
    expect(quoteStatusLabel("draft")).toBe("Brouillon");
    expect(quoteStatusLabel("sent")).toBe("Envoyé · en attente du couple");
    expect(quoteStatusLabel("sent", "couple")).toBe("À accepter");
    expect(quoteStatusLabel("accepted")).toBe("Accepté");
    expect(quoteStatusLabel("refused")).toBe("Refusé");
    expect(quoteStatusLabel("refused", "couple")).toBe("Refusé");
    expect(quoteStatusLabel("invoiced")).toBe("Facturé");
  });

  it("affiche Refusé dans le dossier après un refus du couple", () => {
    expect(quoteDossierSummary(["refused"])).toBe("Devis refusé.");
    expect(quoteDossierSummary(["draft"])).toBe("Devis en brouillon. Envoyez-le au couple pour qu'il puisse l'accepter.");
  });

  it("n'autorise l'envoi que depuis un brouillon", () => {
    expect(quoteCanBeSent("draft")).toBe(true);
    expect(quoteCanBeSent("sent")).toBe(false);
    expect(quoteCanBeSent("accepted")).toBe(false);
  });

  it("n'ouvre acompte, facture et avoir qu'après acceptation", () => {
    expect(quoteAcceptedForBilling("draft")).toBe(false);
    expect(quoteAcceptedForBilling("sent")).toBe(false);
    expect(quoteAcceptedForBilling("refused")).toBe(false);
    expect(quoteAcceptedForBilling("accepted")).toBe(true);
    expect(quoteAcceptedForBilling("invoiced")).toBe(true);
  });
});
