import { describe, expect, it } from "vitest";
import { trialNotifyOffset } from "./trial-chrome";

describe("trial chrome", () => {
  it("keeps header icons below the trial banner", () => {
    expect(trialNotifyOffset(0)).toBe(0);
    expect(trialNotifyOffset(72.4)).toBe(72);
    expect(trialNotifyOffset(Number.NaN)).toBe(0);
  });
});
