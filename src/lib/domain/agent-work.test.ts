import { describe, expect, it } from "vitest";
import {
  AGENT_ACTIONS,
  AGENT_AI_NOTICE,
  ENTRUSTED_ACCOUNTS,
  agentActionsFor,
  comptaSendHint,
  consultAccount,
  emptyPreviewWork,
  matchTicket,
  missingPieces,
  prepareAccountantSend,
  prepareConnection,
  readPreviewWork,
  readyPieces,
  receiveTicket,
  recordToll,
  validateAction,
  validateMatch,
} from "./agent-work";

describe("travail de l'agent", () => {
  it("avance le scénario du péage seulement dans l'ordre, puis prépare l'envoi", () => {
    let work = emptyPreviewWork();
    expect(recordToll(work).scenario).toBe("idle");
    work = consultAccount(work);
    expect(work.scenario).toBe("consulted");
    expect(readyPieces(emptyPreviewWork())).toEqual([]);
    expect(missingPieces(emptyPreviewWork())).toEqual([]);
    expect(missingPieces(work)).toContain("Ticket du péage A10");
    work = recordToll(work);
    work = receiveTicket(work, "photo");
    expect(work.ticketSource).toBe("photo");
    work = matchTicket(work);
    expect(readyPieces(work)).not.toContain("Ticket de péage rapproché");
    work = validateMatch(work);
    expect(readyPieces(work)).toContain("Ticket de péage rapproché");
    expect(missingPieces(work)).not.toContain("Ticket du péage A10");
    expect(prepareAccountantSend(emptyPreviewWork()).scenario).toBe("idle");
    work = prepareAccountantSend(work);
    expect(work.scenario).toBe("prepared");
  });

  it("ne prépare une connexion qu'une fois et ne stocke aucun secret", () => {
    const work = prepareConnection(emptyPreviewWork(), "banque");
    expect(prepareConnection(work, "banque").preparedConnections).toEqual(["banque"]);
    expect(ENTRUSTED_ACCOUNTS.find((item) => item.id === "banque")?.consultationOnly).toBe(true);
    expect(JSON.stringify(work)).not.toMatch(/password|mot de passe/i);
  });

  it("retire la galerie des actions hors photographe et vidéaste", () => {
    expect(agentActionsFor(true).map((item) => item.id)).toContain("galerie");
    expect(agentActionsFor(false).map((item) => item.id)).not.toContain("galerie");
    expect(AGENT_ACTIONS).toHaveLength(8);
    expect(validateAction(emptyPreviewWork(), "mail").validatedActions).toEqual(["mail"]);
    expect(readPreviewWork("{").scenario).toBe("idle");
  });

  it("garde un texte neutre pour un dossier comptable vide ou incomplet", () => {
    expect(comptaSendHint([], [])).toBe("Ajoutez vos premières pièces.");
    expect(comptaSendHint(["Relevé du compte professionnel"], ["Ticket du péage A10"])).toBe(
      "Pièce manquante : Ticket du péage A10.",
    );
    expect(AGENT_AI_NOTICE).toContain("L'agent sera bientôt activé");
    expect(AGENT_AI_NOTICE).not.toMatch(/Aucun modèle|service externe/i);
  });
});
