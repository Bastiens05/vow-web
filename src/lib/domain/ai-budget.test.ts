import { describe, expect, it } from "vitest";
import { aiBudgetExceeded, aiMonthlyBudgetCents, aiPriceModel, estimateAiCostCents } from "./ai-budget";
import { AGENT_MODEL, DRAFT_MODEL } from "./assistant";
import { laterFeatureEnabled } from "./release-flags";

describe("ai budget", () => {
  it("defaults to 5 euros and refuses once the ceiling is reached", () => {
    expect(aiMonthlyBudgetCents({})).toBe(500);
    expect(aiMonthlyBudgetCents({ AI_MONTHLY_BUDGET_EUR: "5" })).toBe(500);
    expect(estimateAiCostCents(1000, 500, "flash-lite")).toBeGreaterThanOrEqual(1);
    expect(aiBudgetExceeded(500, 500)).toBe(true);
    expect(aiBudgetExceeded(499, 500)).toBe(false);
  });

  it("prices flash above flash-lite for the same tokens", () => {
    expect(AGENT_MODEL).toBe("google/gemini-2.5-flash");
    expect(DRAFT_MODEL).toBe("google/gemini-2.5-flash-lite");
    expect(aiPriceModel(AGENT_MODEL)).toBe("flash");
    expect(aiPriceModel(DRAFT_MODEL)).toBe("flash-lite");
    expect(estimateAiCostCents(1_000_000, 1_000_000, "flash")).toBeGreaterThan(estimateAiCostCents(1_000_000, 1_000_000, "flash-lite"));
  });

  it("keeps later features off unless the flag is true", () => {
    expect(laterFeatureEnabled("tarifs", {})).toBe(false);
    expect(laterFeatureEnabled("gallery", { FEATURE_GALLERY_PROD: "true" })).toBe(true);
  });
});
