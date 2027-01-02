import { describe, expect, it } from "vitest";
import { normalizeReferralCode, referralCreditCents, referralSignupHref } from "./referral";

describe("parrainage", () => {
  it("accepte un code simple et refuse le reste", () => {
    expect(normalizeReferralCode(" ab12cd34 ")).toBe("AB12CD34");
    expect(normalizeReferralCode("xx")).toBeNull();
    expect(normalizeReferralCode("code avec espace")).toBeNull();
  });

  it("offre un mois au tarif réellement payé", () => {
    expect(referralCreditCents(3900, null)).toBe(3900);
    expect(referralCreditCents(3900, 30)).toBe(2730);
    expect(referralSignupHref("AB12CD34", "pro")).toContain("parrain=AB12CD34");
    expect(referralSignupHref("AB12CD34", "pro")).toContain("formule=pro");
  });
});
