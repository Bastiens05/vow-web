import { describe, expect, it } from "vitest";
import { legalPhoneDisplay } from "./legal";

describe("legalPhoneDisplay", () => {
  it("n'affiche pas de numéro tant qu'aucun n'est fourni", () => {
    expect(legalPhoneDisplay("")).toBe("Numéro communiqué prochainement");
    expect(legalPhoneDisplay("   ")).toBe("Numéro communiqué prochainement");
    expect(legalPhoneDisplay()).toBe("Numéro communiqué prochainement");
  });
});
