import { describe, expect, it } from "vitest";
import { COUPLE_VAULT_RUBRICS, coupleVaultLabel, isCoupleVaultRubric } from "./vault";

describe("coffre couple", () => {
  it("propose seulement les rubriques des mariés", () => {
    expect(COUPLE_VAULT_RUBRICS.map((item) => item.label)).toEqual([
      "Pièces d'identité",
      "Contrats signés",
      "Plan d'accès",
      "Justificatifs",
    ]);
    expect(isCoupleVaultRubric("rib")).toBe(false);
    expect(isCoupleVaultRubric("insurance")).toBe(false);
  });

  it("garde lisible une pièce déjà déposée sous une ancienne rubrique", () => {
    expect(coupleVaultLabel("rib")).toBe("RIB");
    expect(coupleVaultLabel("insurance")).toBe("Attestation d'assurance");
    expect(coupleVaultLabel("address")).toBe("Justificatifs");
    expect(coupleVaultLabel("custom", "Livret")).toBe("Livret");
  });
});
