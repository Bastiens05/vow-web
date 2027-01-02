import { describe, expect, it } from "vitest";
import { siretSignupError, validateVendorSignupStep, vendorSignupReady, type VendorSignupFields } from "./vendor-signup";

const valid: VendorSignupFields = {
  category: "photographer",
  firstName: "Camille",
  lastName: "Durand",
  businessName: "Studio Durand",
  email: "camille@example.com",
  password: "motdepasse",
  legalStatus: "auto_entreprise",
  siret: "732 829 320 00074",
  vatFranchise: "oui",
  mediatorName: "Société Médiation Professionnelle",
  mediatorWebsite: "https://www.mediateur-consommation-smp.fr",
  street: "12 rue des Lilas",
  postcode: "75011",
  city: "Paris",
  plan: "pro",
  legalAccepted: true,
  termsAccepted: true,
};

describe("vendor signup validation", () => {
  it("accepte un SIRET Luhn valide et refuse un numéro faux", () => {
    expect(siretSignupError("73282932000074")).toBeNull();
    expect(siretSignupError("73282932000075")).toBe("Le SIRET doit contenir 14 chiffres valides.");
    expect(siretSignupError("")).toBe("Le SIRET est obligatoire.");
  });

  it("exige les champs de chaque étape", () => {
    expect(validateVendorSignupStep(1, { ...valid, category: "" }).category).toBe("Choisissez votre métier.");
    expect(validateVendorSignupStep(2, { ...valid, firstName: "" }).firstName).toBe("Indiquez votre prénom.");
    expect(validateVendorSignupStep(3, { ...valid, password: "court" }).password).toBe("Mot de passe trop court.");
    expect(validateVendorSignupStep(4, { ...valid, mediatorName: "" }).mediatorName).toMatch(/médiateur/);
    expect(validateVendorSignupStep(4, { ...valid, street: "" }).street).toMatch(/rue/);
    expect(validateVendorSignupStep(4, { ...valid, postcode: "75" }).postcode).toMatch(/code postal/);
    expect(validateVendorSignupStep(6, { ...valid, termsAccepted: false }).termsAccepted).toMatch(/CGV/);
    expect(vendorSignupReady(valid)).toBe(true);
  });
});
