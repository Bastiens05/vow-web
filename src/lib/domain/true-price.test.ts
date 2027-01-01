import { describe, expect, it } from "vitest";
import {
  compareFormulas,
  DEFAULT_SOCIAL_CHARGES_BPS,
  formulaMarginCents,
  formulaTone,
  minimumWeddingPriceCents,
  percentToBps,
  variableCostsCents,
  type TruePriceInputs,
} from "./true-price";

const sample: TruePriceInputs = {
  desiredAnnualNetCents: 3_000_000,
  socialChargesBps: DEFAULT_SOCIAL_CHARGES_BPS,
  annualFixedCostsCents: 400_000,
  weddingsPerYear: 20,
  variableAlbumCents: 25_000,
  variableAssistantCents: 15_000,
  variableLabCents: 8_000,
  variablePackagingCents: 2_000,
  variableShippingCents: 1_500,
  variableTravelCents: 8_500,
};

describe("mon vrai prix", () => {
  it("applique le taux micro-entreprise BNC 21,2 % + CFP 0,2 %", () => {
    expect(DEFAULT_SOCIAL_CHARGES_BPS).toBe(2140);
    expect(percentToBps("21,4")).toBe(2140);
  });

  it("calcule le prix minimum par mariage selon la formule demandée", () => {
    // (30000 / (1 - 0,214) + 4000) / 20 + 600 = 2708,396... €
    expect(variableCostsCents(sample)).toBe(60_000);
    expect(minimumWeddingPriceCents(sample)).toBe(270_840);
  });

  it("refuse un nombre de mariages nul ou un taux de 100 %", () => {
    expect(minimumWeddingPriceCents({ ...sample, weddingsPerYear: 0 })).toBeNull();
    expect(minimumWeddingPriceCents({ ...sample, socialChargesBps: 10_000 })).toBeNull();
  });

  it("compare chaque formule au prix minimum avec la marge et un feu", () => {
    const compared = compareFormulas(
      [
        { id: "a", title: "Essentielle", priceCents: 280_000 },
        { id: "b", title: "Juste", priceCents: 180_000 },
        { id: "c", title: "Sous les coûts", priceCents: 50_000 },
      ],
      sample,
    );
    expect(compared.minimumCents).toBe(270_840);
    expect(compared.rows[0]).toMatchObject({ marginCents: 220_000, tone: "green" });
    expect(compared.rows[1]).toMatchObject({ marginCents: 120_000, tone: "orange" });
    expect(compared.rows[2]).toMatchObject({ marginCents: -10_000, tone: "red" });
    expect(formulaMarginCents(180_000, 60_000)).toBe(120_000);
    expect(formulaTone(270_840, 270_840, 60_000)).toBe("green");
  });
});
