import { describe, expect, it } from "vitest";
import { urssafContribution } from "./urssaf";

describe("cotisations URSSAF 2026", () => {
  it("applique le taux de la nature d'activité, y compris sur un chiffre nul", () => {
    expect(urssafContribution(0, "liberal")).toEqual({ collectedEuros: 0, rate: 0.256, contributionEuros: 0 });
    expect(urssafContribution(1000, "marchandises").contributionEuros).toBe(123);
    expect(urssafContribution(1000, "prestations").contributionEuros).toBe(212);
    expect(urssafContribution(1000, "liberal").contributionEuros).toBe(256);
  });

  it("ne déduit pas le taux du métier", () => {
    expect(urssafContribution(2000, "prestations").rate).not.toBe(urssafContribution(2000, "liberal").rate);
  });
});
