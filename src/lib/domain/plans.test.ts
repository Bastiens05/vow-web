import { describe, expect, it } from "vitest";
import { PLAN_OFFERS, coupleIsFree, currentFormulaLabel, discountedMonthlyCents, featurePlanLabel, featuresIncludedIn, featuresIntroducedIn, formatMonthlyEuros, hasFeature, planIncludes, planLabel, testerInviteHref, testerOfferLabel, trialFormulaNote, vendorSignupHref } from "./plans";

describe("plans", () => {
  it("prices Gratuit, Pro and Équipe and keeps couples free", () => {
    expect(coupleIsFree()).toBe(true);
    expect(PLAN_OFFERS.map((plan) => plan.price)).toEqual(["19 €/mois", "39 €/mois"]);
    expect(PLAN_OFFERS.map((plan) => plan.cents)).toEqual([1900, 3900]);
    expect(PLAN_OFFERS[0]?.annualPrice).toBe("190 €/an");
    expect(PLAN_OFFERS.some((plan) => plan.price.includes("29") || plan.price.includes("49") || plan.price.includes("89"))).toBe(false);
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
    expect(featurePlanLabel("crew")).toBe("Équipe");
  });

  it("lists inclusions from the shared source of truth", () => {
    const essentiel = featuresIntroducedIn("essentiel").map((item) => item.key);
    expect(essentiel).toEqual(["tech_sheet", "delivery", "admin_docs", "cashflow"]);
    expect(featuresIntroducedIn("studio").map((item) => item.key)).toEqual(["crew"]);
    const studio = featuresIncludedIn("studio").map((item) => item.key);
    expect(studio).toContain("tech_sheet");
    expect(studio).toContain("cashflow");
    expect(studio).toContain("crew");
    expect(planLabel("studio", true)).toBe("Équipe (offert)");
    expect(planLabel("essentiel")).toBe("Gratuit");
    expect(planLabel("pro")).toBe("Pro");
    expect(currentFormulaLabel({ plan: "essentiel", trial: true })).toBe("Essai Pro");
    expect(currentFormulaLabel({ plan: "essentiel", trial: false })).toBe("Gratuit");
    expect(trialFormulaNote(14)).toBe("14 jours restants. Elle bascule automatiquement en Gratuit après l'essai, sans carte requise.");
    expect(trialFormulaNote(1)).toBe("1 jour restant. Elle bascule automatiquement en Gratuit après l'essai, sans carte requise.");
    expect(vendorSignupHref("studio")).toBe("/inscription?role=vendor&plan=studio");
  });

  it("formats the tester offer and invite link", () => {
    expect(testerOfferLabel("2027-11-12T11:00:00.000Z", 40)).toBe(
      "Offre testeur : gratuit jusqu'au 12/11/2027, puis -40 % à vie",
    );
    expect(discountedMonthlyCents(2900, 40)).toBe(1740);
    expect(discountedMonthlyCents(4900, 40)).toBe(2940);
    expect(discountedMonthlyCents(8900, 40)).toBe(5340);
    expect(formatMonthlyEuros(1740)).toBe("17,40 €/mois");
    expect(formatMonthlyEuros(2940)).toBe("29,40 €/mois");
    expect(formatMonthlyEuros(5340)).toBe("53,40 €/mois");
    expect(testerInviteHref("alex@example.com", "tok-1")).toBe(
      "/inscription?role=vendor&email=alex%40example.com&invite=tok-1",
    );
  });

});
