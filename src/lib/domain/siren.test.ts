import { describe, expect, it } from "vitest";
import { companyNumberError, luhnOk, sirenFromCompanyNumber } from "./siren";

describe("SIREN et SIRET", () => {
  it("accepte un SIREN et un SIRET valides (Luhn)", () => {
    expect(luhnOk("732829320")).toBe(true);
    expect(companyNumberError("732829320")).toBeNull();
    expect(companyNumberError("73282932000074")).toBeNull();
    expect(sirenFromCompanyNumber("732 829 320 00074")).toBe("732829320");
  });

  it("refuse une longueur ou une clé fausse", () => {
    expect(companyNumberError("123")).toMatch(/9 chiffres/);
    expect(companyNumberError("732829321")).toMatch(/9 chiffres/);
    expect(companyNumberError("73282932000075")).toMatch(/14 chiffres/);
  });
});
