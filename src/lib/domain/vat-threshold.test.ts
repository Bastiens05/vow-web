import { describe, expect, it } from "vitest";
import { proratedVatTolerance, vatThresholdView } from "./vat-threshold";

describe("vat threshold", () => {
  it("shows the share of the 37 500 € services threshold and warns from 80 %", () => {
    const view = vatThresholdView({
      previousYearEuros: 31_500,
      currentYearEuros: 12_000,
      createdAt: "2024-03-01T00:00:00Z",
      today: "2027-01-01",
    });
    expect(view.percent).toBe(84);
    expect(view.basisEuros).toBe(31_500);
    expect(view.warn).toBe(true);
    expect(view.thresholdEuros).toBe(37_500);
    expect(view.toleranceEuros).toBe(41_250);
    expect(view.microCeilingEuros).toBe(83_600);
  });

  it("uses current-year revenue against 37 500 € in the creation year", () => {
    const view = vatThresholdView({
      previousYearEuros: 0,
      currentYearEuros: 30_000,
      createdAt: "2027-01-01T00:00:00Z",
      today: "2027-01-01",
    });
    expect(view.creationYear).toBe(true);
    expect(view.percent).toBe(80);
    expect(view.warn).toBe(true);
    expect(view.toleranceEuros).toBe(41_250);
  });

  it("prorates the current-year tolerance only in the creation year", () => {
    expect(proratedVatTolerance("2024-06-01T00:00:00Z", "2027-01-01")).toBe(41_250);
    const created = proratedVatTolerance("2027-07-01T00:00:00Z", "2027-07-01");
    expect(created).toBeGreaterThan(20_000);
    expect(created).toBeLessThan(41_250);
  });

  it("stays informational below 80 %", () => {
    const view = vatThresholdView({
      previousYearEuros: 10_000,
      currentYearEuros: 4_000,
      createdAt: "2025-01-01T00:00:00Z",
      today: "2027-01-01",
    });
    expect(view.percent).toBe(27);
    expect(view.warn).toBe(false);
  });
});
