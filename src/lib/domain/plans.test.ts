import { describe, expect, it } from "vitest";
import { PLAN_LIMITS, PLAN_OFFERS, PLAN_SUMMARIES, coupleIsFree, discountedMonthlyCents, featurePlanLabel, featuresIncludedIn, featuresIntroducedIn, formatMonthlyEuros, displayedVendorPlan, galleryQuotaPlan, hasFeature, planCardFeatures, planCardHighlights, planIncludes, planLabel, testerInviteHref, testerOfferLabel, vendorSignupHref } from "./plans";

describe("plans", () => {
  it("prices Essentiel, Pro and Studio and keeps couples free", () => {
    expect(coupleIsFree()).toBe(true);
    expect(PLAN_OFFERS.map((plan) => plan.cents)).toEqual([2900, 3900, 6900]);
    expect(PLAN_OFFERS.map((plan) => plan.yearlyCents)).toEqual([29000, 39000, 69000]);
    expect(PLAN_OFFERS[0]?.price).toBe("29 €/mois");
    expect(PLAN_LIMITS.essentiel.weddingsPerYear).toBeNull();
    expect(PLAN_LIMITS.pro.storageGb).toBe(400);
    expect(PLAN_LIMITS.studio.users).toBe(5);
    expect(PLAN_OFFERS.map((plan) => plan.storageGb)).toEqual([150, 400, 1000]);
    expect(PLAN_SUMMARIES.essentiel).toBe("Mariages illimités, 150 Go, 1 utilisateur.");
    expect(PLAN_SUMMARIES.studio).toBe("Mariages illimités, 1 To, 5 utilisateurs.");
    expect(planCardFeatures("essentiel")).toEqual([
      "Mariages illimités",
      "Galerie privée 150 Go",
      "Devis et factures inclus",
      "1 utilisateur",
    ]);
    expect(planCardFeatures("essentiel").join(" ")).not.toMatch(/stockage illimité/i);
    expect(planCardHighlights("essentiel")).toEqual(["Galerie privée 150 Go", "Devis et factures inclus"]);
    expect(PLAN_SUMMARIES.pro).toBe("Mariages illimités, 400 Go, 2 utilisateurs.");
    expect(galleryQuotaPlan({ status: "trialing", plan: null })).toBe("pro");
    expect(displayedVendorPlan({ status: "trialing", plan: "essentiel", trial_ends_at: "2027-01-15T00:00:00.000Z" }, new Date("2027-01-01T00:00:00.000Z"))).toBe("pro");
    expect(displayedVendorPlan({ status: "active", plan: "studio" })).toBe("studio");
    expect(
      displayedVendorPlan(
        { status: "trialing", plan: "studio", trial_ends_at: "2027-01-15T00:00:00.000Z", stripe_subscription_id: "sub_1" },
        new Date("2027-01-01T00:00:00.000Z"),
      ),
    ).toBe("studio");
  });

  it("nests Studio inside Pro inside Essentiel", () => {
    expect(planIncludes("studio", "essentiel")).toBe(true);
    expect(planIncludes("pro", "essentiel")).toBe(true);
    expect(planIncludes("essentiel", "pro")).toBe(false);
    expect(hasFeature({ role: "vendor", plan: "essentiel" }, "cashflow")).toBe(true);
    expect(hasFeature({ role: "vendor", plan: null }, "cashflow")).toBe(true);
    expect(hasFeature({ role: "vendor" }, "cashflow")).toBe(true);
    expect(hasFeature({ role: "vendor", plan: "pro" }, "cashflow")).toBe(true);
    expect(hasFeature({ role: "vendor", plan: "pro" }, "crew")).toBe(false);
    expect(hasFeature({ role: "vendor", plan: "studio" }, "crew")).toBe(true);
    expect(hasFeature({ role: "vendor", plan: "studio" }, "speech_subtitles")).toBe(true);
    expect(hasFeature({ role: "couple" }, "guest_live")).toBe(true);
    expect(hasFeature({ role: "vendor", plan: "studio" }, "guest_live")).toBe(false);
    expect(featurePlanLabel("cashflow")).toBeNull();
    expect(featurePlanLabel("crew")).toBe("Studio");
  });

  it("lists inclusions from the shared source of truth", () => {
    const essentiel = featuresIntroducedIn("essentiel").map((item) => item.key);
    expect(essentiel).toEqual(["tech_sheet", "delivery", "admin_docs", "cashflow"]);
    expect(featuresIntroducedIn("studio").map((item) => item.key)).toEqual(["crew"]);
    const studio = featuresIncludedIn("studio").map((item) => item.key);
    expect(studio).toContain("tech_sheet");
    expect(studio).toContain("cashflow");
    expect(studio).toContain("crew");
    expect(planLabel("studio", true)).toBe("Studio (offert)");
    expect(planLabel("pro")).toBe("Pro");
    expect(vendorSignupHref("studio")).toBe("/inscription?role=vendor&formule=studio");
  });

  it("formats the tester offer and invite link", () => {
    expect(testerOfferLabel("2027-11-12T11:00:00.000Z", 40)).toBe(
      "Offre testeur : gratuit jusqu'au 12/11/2027, puis -40 % à vie",
    );
    expect(discountedMonthlyCents(2900, 40)).toBe(1740);
    expect(discountedMonthlyCents(3900, 40)).toBe(2340);
    expect(discountedMonthlyCents(6900, 40)).toBe(4140);
    expect(formatMonthlyEuros(1740)).toBe("17,40 €/mois");
    expect(formatMonthlyEuros(2340)).toBe("23,40 €/mois");
    expect(formatMonthlyEuros(4140)).toBe("41,40 €/mois");
    expect(testerInviteHref("alex@example.com", "tok-1")).toBe(
      "/inscription?role=vendor&email=alex%40example.com&invite=tok-1",
    );
  });

});
