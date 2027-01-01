import { describe, expect, it } from "vitest";
import {
  fillLegalPlaceholders,
  LEGAL_MEDIATOR,
  LEGAL_SIREN,
  legalMediatorConfirmed,
  legalPlaceholderOpen,
  legalPublishedAt,
  legalRegistration,
  documentRegistrationLine,
  legalRegistrationLine,
  withoutUnconfirmedMediator,
} from "./legal-config";
import { legalAddressLine, liveCheckoutBlocked } from "@/server/legal-address";

describe("legal config", () => {
  it("shows the SIREN until LEGAL_SIRET is set, and publishes the domiciliation address by default", () => {
    expect(LEGAL_SIREN).toBe("934 683 624");
    expect(legalRegistration({})).toEqual({ label: "SIREN", value: "934 683 624" });
    expect(legalRegistrationLine({})).toBe("SIREN 934 683 624");
    expect(legalRegistrationLine({})).not.toContain("00019");
    expect(documentRegistrationLine("93468362400019")).toBe("SIREN 934 683 624");
    expect(documentRegistrationLine("12345678901234")).toBe("SIREN 123456789 · SIRET 12345678901234");
    expect(legalRegistration({ LEGAL_SIRET: "93468362400099" })).toEqual({ label: "SIRET", value: "934 683 624 00099" });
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
    expect(fillLegalPlaceholders("[immatriculation], [adresse], [médiateur]", hidden, { VERCEL_ENV: "preview" })).toContain("SIREN 934 683 624");
    expect(fillLegalPlaceholders("[immatriculation]", hidden, { LEGAL_SIRET: "934 683 624 00099" })).toContain("SIRET 934 683 624 00099");
    expect(legalMediatorConfirmed({})).toBe(true);
    expect(LEGAL_MEDIATOR).toContain("saisine@mediateur-consommation-smp.fr");
    expect(LEGAL_MEDIATOR).toContain("30/11/2026");
    expect(withoutUnconfirmedMediator("médiation auprès de [médiateur].", { LEGAL_MEDIATOR_CONFIRMED: "false" })).toBe("");
    expect(fillLegalPlaceholders("médiation auprès de [médiateur].", hidden, {})).toContain("Société Médiation Professionnelle");
  });

  it("blocks live Stripe checkout when the address is hidden or empty", () => {
    expect(liveCheckoutBlocked({ STRIPE_SECRET_KEY: "sk_test_x", LEGAL_SHOW_ADDRESS: "false" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live", LEGAL_SHOW_ADDRESS: "false", LEGAL_ADDRESS: "45 route de Cagnac, 33460 Arcins" })).toBe(true);
    expect(liveCheckoutBlocked({ STRIPE_SECRET_KEY: "sk_live_x", LEGAL_SHOW_ADDRESS: "true", LEGAL_ADDRESS: "" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live", LEGAL_SHOW_ADDRESS: "true", LEGAL_ADDRESS: "Domiciliation, 33000 Bordeaux" })).toBe(false);
    expect(liveCheckoutBlocked({ STRIPE_MODE: "live" })).toBe(false);
  });
});
