import { describe, expect, it } from "vitest";
import { LEGAL_PHONE, legalPhoneDisplay } from "./legal";

describe("legalPhoneDisplay", () => {
  it("annonce un numéro à venir tant que la valeur est vide", () => {
    expect(legalPhoneDisplay("")).toBe("Numéro communiqué prochainement");
    expect(legalPhoneDisplay("   ")).toBe("Numéro communiqué prochainement");
  });

  it("affiche le numéro des mentions légales", () => {
    expect(LEGAL_PHONE).toBe("06 89 11 80 12");
    expect(legalPhoneDisplay()).toBe("06 89 11 80 12");
  });
});
