import { describe, expect, it } from "vitest";
import {
  composeLegalAddress,
  documentSettingsFromSignup,
  legalFormFromStatus,
  legalFormLabel,
  legalStatusFromForm,
  mediatorMention,
  quoteVatMention,
  showEiFor,
} from "./company-profile";
import { VAT_CIBS } from "./document-pdf";

describe("signup company mapping", () => {
  it("garde une SASU comme SASU dans les réglages et sur le devis", () => {
    const settings = documentSettingsFromSignup({
      legalStatus: "sasu",
      vatFranchise: false,
      mediatorName: "Société Médiation Professionnelle",
      mediatorWebsite: "https://www.mediateur-consommation-smp.fr",
    });
    expect(legalFormFromStatus("sasu")).toBe("sasu");
    expect(legalStatusFromForm(settings.legalForm)).toBe("sasu");
    expect(legalFormLabel(settings.legalForm)).toBe("SASU");
    expect(showEiFor(settings.legalForm)).toBe(false);
    expect(settings.legalForm).toBe("sasu");
  });

  it("enregistre le médiateur et son site une seule fois", () => {
    const settings = documentSettingsFromSignup({
      legalStatus: "sasu",
      vatFranchise: true,
      mediatorName: "Société Médiation Professionnelle · https://www.mediateur-consommation-smp.fr",
      mediatorWebsite: "https://www.mediateur-consommation-smp.fr",
    });
    expect(settings.mediator).toBe("Société Médiation Professionnelle");
    expect(settings.mediatorWebsite).toBe("https://www.mediateur-consommation-smp.fr");
    const line = mediatorMention(settings.mediator, settings.mediatorWebsite);
    expect(line).toBe("Société Médiation Professionnelle · https://www.mediateur-consommation-smp.fr");
    expect(line.split("https://www.mediateur-consommation-smp.fr")).toHaveLength(2);
  });

  it("distingue la franchise et l’assujettissement, et compose l’adresse", () => {
    expect(quoteVatMention(true)).toBe(VAT_CIBS);
    expect(quoteVatMention(false)).toBe("TVA 20 % incluse dans le total TTC.");
    expect(composeLegalAddress("12 rue des Lilas", "75011", "Paris")).toBe("12 rue des Lilas, 75011 Paris");
    const registered = documentSettingsFromSignup({
      legalStatus: "sasu",
      vatFranchise: false,
      mediatorName: "Médiateur",
      mediatorWebsite: "https://mediateur.example",
    });
    expect(registered.vatFranchise).toBe(false);
    expect(JSON.stringify(registered).length).toBeLessThanOrEqual(500);
  });
});
