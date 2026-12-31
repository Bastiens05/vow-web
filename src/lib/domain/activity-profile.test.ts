import { describe, expect, it } from "vitest";
import { readActivityProfile } from "./activity-profile";

describe("activity profile", () => {
  it("garde la nature de cotisations choisie, sans la déduire du métier", () => {
    const profile = readActivityProfile({
      legalStatus: "auto_entreprise",
      urssafNature: "prestations",
      vatFranchise: "oui",
      hasAccountant: "non",
    });
    expect(profile?.urssafNature).toBe("prestations");
    expect(profile?.legalStatus).toBe("auto_entreprise");
  });

  it("refuse un profil incomplet", () => {
    expect(
      readActivityProfile({
        legalStatus: "societe",
        urssafNature: "",
        vatFranchise: "non",
        hasAccountant: "oui",
      }),
    ).toBeNull();
  });
});
