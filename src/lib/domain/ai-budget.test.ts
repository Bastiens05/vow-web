import { describe, expect, it } from "vitest";
import { aiBudgetExceeded, aiMonthlyBudgetCents, estimateAiCostCents } from "./ai-budget";
import { laterFeatureEnabled } from "./release-flags";

describe("ai budget", () => {
  it("defaults to 10 euros and refuses once the ceiling is reached", () => {
    expect(aiMonthlyBudgetCents({})).toBe(1000);
    expect(aiMonthlyBudgetCents({ AI_MONTHLY_BUDGET_EUR: "10" })).toBe(1000);
    expect(estimateAiCostCents(1000, 500)).toBeGreaterThanOrEqual(1);
    expect(aiBudgetExceeded(1000, 1000)).toBe(true);
    expect(aiBudgetExceeded(999, 1000)).toBe(false);
  });

  it("keeps later features off unless the flag is true", () => {
    expect(laterFeatureEnabled("tarifs", {})).toBe(false);
    expect(laterFeatureEnabled("gallery", { FEATURE_GALLERY_PROD: "true" })).toBe(true);
  });
});
