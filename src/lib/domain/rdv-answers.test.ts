import { describe, expect, it } from "vitest";
import { decodeRdvNote, encodeRdvNote, joinFieldAnswers } from "./rdv-answers";

describe("réponses du premier rendez-vous", () => {
  it("conserve la réponse principale et la note libre", () => {
    const stored = encodeRdvNote("Lina · Tom", "Allergie au pollen");
    expect(decodeRdvNote(stored)).toEqual({ answer: "Lina · Tom", note: "Allergie au pollen" });
  });

  it("relit une ancienne note libre sans marqueur", () => {
    expect(decodeRdvNote("Note historique")).toEqual({ answer: "", note: "Note historique" });
  });

  it("assemble les champs d'une question", () => {
    expect(joinFieldAnswers(["Lina", "Tom"])).toBe("Lina · Tom");
  });
});
