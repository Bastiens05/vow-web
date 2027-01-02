import { isVendorCategory, type VendorCategory } from "@/lib/domain/categories";
import { isLegalStatus, type LegalStatus } from "@/lib/domain/activity-profile";
import { isVendorPlan, type VendorPlan } from "@/lib/domain/plans";
import { frenchVatNumberError } from "@/lib/domain/company-profile";
import { luhnOk, normalizeCompanyNumber } from "@/lib/domain/siren";

export const SIGNUP_METIERS: readonly { id: VendorCategory; label: string }[] = [
  { id: "photographer", label: "Photographe" },
  { id: "videographer", label: "Vidéaste" },
  { id: "dj", label: "DJ" },
  { id: "florist", label: "Fleuriste" },
  { id: "caterer", label: "Traiteur" },
  { id: "venue", label: "Lieu" },
  { id: "planner", label: "Wedding planner" },
  { id: "other", label: "Autre" },
];

export const SIGNUP_STATUTS: readonly { id: LegalStatus; label: string }[] = [
  { id: "auto_entreprise", label: "EI micro" },
  { id: "ei_reel", label: "EI au réel" },
  { id: "eurl", label: "EURL" },
  { id: "sasu", label: "SASU" },
  { id: "sarl", label: "SARL" },
  { id: "sas", label: "SAS" },
  { id: "autre", label: "Autre" },
];

export type VendorSignupFields = {
  category: string;
  firstName: string;
  lastName: string;
  businessName: string;
  email: string;
  password: string;
  legalStatus: string;
  siret: string;
  vatFranchise: string;
  vatNumber: string;
  mediatorName: string;
  mediatorWebsite: string;
  street: string;
  postcode: string;
  city: string;
  plan: string;
  legalAccepted: boolean;
  termsAccepted: boolean;
};

export type VendorSignupErrors = Partial<Record<keyof VendorSignupFields, string>>;

export function siretSignupError(value: string): string | null {
  const digits = normalizeCompanyNumber(value);
  if (!digits) return "Le SIRET est obligatoire.";
  if (!/^\d{14}$/.test(digits) || !luhnOk(digits)) return "Le SIRET doit contenir 14 chiffres valides.";
  return null;
}

export function validateVendorSignupStep(step: number, fields: VendorSignupFields): VendorSignupErrors {
  const errors: VendorSignupErrors = {};
  if (step === 1 && !isVendorCategory(fields.category)) errors.category = "Choisissez votre métier.";
  if (step === 2) {
    if (!fields.firstName.trim()) errors.firstName = "Indiquez votre prénom.";
    if (!fields.lastName.trim()) errors.lastName = "Indiquez votre nom.";
    if (fields.businessName.trim().length < 2) errors.businessName = "Indiquez le nom commercial.";
  }
  if (step === 3) {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email.trim())) errors.email = "Indiquez un e-mail valide.";
    if (fields.password.length < 8) errors.password = "Mot de passe trop court.";
  }
  if (step === 4) {
    if (!isLegalStatus(fields.legalStatus)) errors.legalStatus = "Choisissez votre statut juridique.";
    const siret = siretSignupError(fields.siret);
    if (siret) errors.siret = siret;
    if (fields.vatFranchise !== "oui" && fields.vatFranchise !== "non") {
      errors.vatFranchise = "Indiquez si vous bénéficiez de la franchise en base de TVA.";
    }
    if (fields.vatFranchise === "non") {
      const vatError = frenchVatNumberError(fields.vatNumber, fields.siret);
      if (vatError) errors.vatNumber = vatError;
    }
    if (!fields.mediatorName.trim()) errors.mediatorName = "Le médiateur de la consommation est obligatoire.";
    if (!fields.mediatorWebsite.trim()) errors.mediatorWebsite = "Indiquez le site du médiateur.";
    if (fields.street.trim().length < 3) errors.street = "Indiquez la rue de l’adresse professionnelle.";
    if (!/^\d{5}$/.test(fields.postcode.trim())) errors.postcode = "Indiquez un code postal à 5 chiffres.";
    if (fields.city.trim().length < 2) errors.city = "Indiquez la ville.";
  }
  if (step === 5 && !isVendorPlan(fields.plan)) errors.plan = "Choisissez une formule.";
  if (step === 6) {
    if (!fields.legalAccepted) errors.legalAccepted = "Confirmez les mentions légales.";
    if (!fields.termsAccepted) errors.termsAccepted = "Acceptez les CGV et les CGU.";
  }
  return errors;
}

export function passwordPromptStaysVisible(askAgain: boolean, passwordLength: number): boolean {
  void passwordLength;
  return askAgain;
}

export function vendorSignupReady(fields: VendorSignupFields): boolean {
  return [1, 2, 3, 4, 5, 6].every((step) => Object.keys(validateVendorSignupStep(step, fields)).length === 0);
}

export function defaultUrssafNature(category: VendorCategory): "marchandises" | "prestations" | "liberal" {
  if (category === "florist" || category === "caterer") return "marchandises";
  if (category === "photographer" || category === "videographer" || category === "planner") return "liberal";
  return "prestations";
}

export function planChoice(value: string): VendorPlan | null {
  return isVendorPlan(value) ? value : null;
}
