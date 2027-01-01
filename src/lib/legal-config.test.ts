import { describe, expect, it } from "vitest";
import { fillLegalPlaceholders, LEGAL_MEDIATOR, LEGAL_SIRET, legalMediatorConfirmed, legalPlaceholderOpen, legalPublishedAt, withoutUnconfirmedMediator } from "./legal-config";
import { legalAddressLine, liveCheckoutBlocked } from "@/server/legal-address";

describe("legal config", () => {
  it("fills SIRET, mediator and date, and publishes the domiciliation address by default", () => {
    expect(LEGAL_SIRET).toBe("934 683 624 00019");
    expect(LEGAL_MEDIATOR).toContain("Société Médiation Professionnelle");
    expect(legalPlaceholderOpen({ VERCEL_ENV: "preview" })).toBe(false);
    expect(legalPlaceholderOpen({ VERCEL_ENV: "preview", LEGAL_MEDIATOR_CONFIRMED: "false" })).toBe(false);
    expect(legalPublishedAt({ VERCEL_ENV: "production", LEGAL_PUBLISHED_AT: "2027-02-01" })).toContain("2027");
    expect(legalPublishedAt({ VERCEL_ENV: "preview" }, new Date("2027-01-01T12:00:00Z"))).toContain("2027");
    expect(legalAddressLine({})).toBe("Bastien Sellier EI, 33 rue de la Chaussée d'Antin, 75009 Paris");
    expect(legalAddressLine({})).not.toContain("Arcins");
    const hidden = legalAddressLine({ LEGAL_SHOW_ADDRESS: "false", LEGAL_ADDRESS: "45 route de Cagnac, 33460 Arcins" });
    expect(hidden).toBe("Adresse communiquée sur demande à contact@ringlink.fr");
    expect(hidden).not.toContain("Cagnac");
    expect(legalAddressLine({ LEGAL_ADDRESS: "45 route de Cagnac, 33460 Arcins" })).not.toContain("Arcins");
    expect(fillLegalPlaceholders("SIRET [SIRET], [adresse], [médiateur]", hidden, { VERCEL_ENV: "preview" })).toContain("934 683 624 00019");
    expect(legalMediatorConfirmed({})).toBe(false);
    expect(withoutUnconfirmedMediator("médiation auprès de [médiateur].")).toBe("");
  });

  it("blocks live Stripe checkout when the address is hidden or empty", () => {
    expect(liveCheckoutBlocked({ STRIPE_SECRET_KEY: "sk_test_x", LEGAL_SHOW_ADDRESS: "false" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live", LEGAL_SHOW_ADDRESS: "false", LEGAL_ADDRESS: "45 route de Cagnac, 33460 Arcins" })).toBe(true);
    expect(liveCheckoutBlocked({ STRIPE_SECRET_KEY: "sk_live_x", LEGAL_SHOW_ADDRESS: "true", LEGAL_ADDRESS: "" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live", LEGAL_SHOW_ADDRESS: "true", LEGAL_ADDRESS: "Domiciliation, 33000 Bordeaux" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live" })).toBe(false);
  });
});
