import { describe, expect, it } from "vitest";
import { trialBannerText, trialDaysLeft, trialPhase, trialPurgeEnabled } from "./trial-lifecycle";

describe("essai", () => {
  it("décompte à partir de la date de fin stockée", () => {
    expect(trialDaysLeft("2027-01-01T00:00:00.000Z", "2027-01-15T00:00:00.000Z", new Date("2027-01-08T00:00:00.000Z"))).toBe(7);
  });

  it("passe en lecture seule 30 jours puis hors fenêtre", () => {
    expect(trialPhase({ status: "trialing", trialEndsAt: "2027-01-01T00:00:00.000Z", now: new Date("2027-01-10T00:00:00.000Z") })).toBe(
      "readonly",
    );
    expect(trialPhase({ status: "expired", trialEndsAt: "2027-01-01T00:00:00.000Z", now: new Date("2027-02-05T00:00:00.000Z") })).toBe(
      "purged_window",
    );
  });

  it("gère le singulier du bandeau", () => {
    expect(
      trialBannerText({ phase: "trial", daysLeft: 1, endsOn: "2 janvier 2027", exportUntil: "1 février 2027" }),
    ).toMatch(/demain/);
  });

  it("laisse la purge désactivée par défaut", () => {
    expect(trialPurgeEnabled({})).toBe(false);
    expect(trialPurgeEnabled({ FEATURE_TRIAL_PURGE: "true" })).toBe(true);
  });
});
