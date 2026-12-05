import { describe, expect, it } from "vitest";
import { LEGAL_PHONE, legalPhoneDisplay } from "./legal";

describe("legalPhoneDisplay", () => {
  it("annonce un numéro à venir tant que la constante est vide", () => {
    expect(LEGAL_PHONE.trim()).toBe("");
    expect(legalPhoneDisplay("")).toBe("Numéro communiqué prochainement");
    expect(legalPhoneDisplay("   ")).toBe("Numéro communiqué prochainement");
  });

  it("affiche le numéro dès qu'il est renseigné", () => {
    expect(legalPhoneDisplay("01 86 00 00 00")).toBe("01 86 00 00 00");
  });
});
