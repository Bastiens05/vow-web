import { describe, expect, it } from "vitest";
import { AGENT_INBOX, AGENT_ROLE, AGENT_SCOPE, isPhotoTrade, photographerAgentHomeCopy } from "./agent-preview";

describe("agent preview", () => {
  it("couvre l'activité quotidienne du photographe", () => {
    expect(AGENT_SCOPE).toEqual(["Demandes", "Mails", "Contrats", "Devis", "Factures", "Galeries", "Contenus", "Échéances"]);
    expect(AGENT_INBOX.map((item) => item.id)).toEqual([
      "demande",
      "mail",
      "contrat",
      "devis",
      "facture",
      "galerie",
      "contenu",
      "echeance",
    ]);
    expect(AGENT_ROLE).toContain("en permanence");
    expect(AGENT_ROLE).toContain("Vous validez avant tout envoi");
  });

  it("réserve l'accueil agent photo au photographe et au vidéaste", () => {
    expect(isPhotoTrade("photographer")).toBe(true);
    expect(isPhotoTrade("videographer")).toBe(true);
    expect(isPhotoTrade("dj")).toBe(false);
    expect(photographerAgentHomeCopy().detail).toContain("même chez vous");
    expect(photographerAgentHomeCopy().detail).toContain("Vous validez");
    expect(photographerAgentHomeCopy().action).toBe("Ouvrir");
  });
});
