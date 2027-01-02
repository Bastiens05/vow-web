import type { LegalStatus } from "@/lib/domain/activity-profile";
import { DEFAULT_DOCUMENT_SETTINGS, type DocumentSettings } from "@/lib/domain/document-settings";

export type LegalForm = DocumentSettings["legalForm"];

export function legalFormFromStatus(status: string): LegalForm {
  if (status === "ei_reel") return "ei";
  if (status === "eurl" || status === "sasu" || status === "sarl" || status === "sas") return status;
  if (status === "autre" || status === "societe") return "societe";
  return "micro";
}

export function legalStatusFromForm(form: string): LegalStatus {
  if (form === "ei") return "ei_reel";
  if (form === "eurl" || form === "sasu" || form === "sarl" || form === "sas") return form;
  if (form === "societe") return "autre";
  return "auto_entreprise";
}

export function legalFormLabel(form: LegalForm): string {
  if (form === "ei") return "EI au réel";
  if (form === "eurl") return "EURL";
  if (form === "sasu") return "SASU";
  if (form === "sarl") return "SARL";
  if (form === "sas") return "SAS";
  if (form === "societe") return "Autre";
  return "EI micro-entrepreneur";
}

export function showEiFor(form: LegalForm): boolean {
  return form === "micro" || form === "ei";
}

export function composeLegalAddress(street: string, postcode: string, city: string): string {
  return `${street.trim()}, ${postcode.trim()} ${city.trim()}`.replace(/\s+/g, " ").trim();
}

export function mediatorNameOnly(name: string, website: string): string {
  const site = website.trim();
  let clean = name.trim();
  if (site && clean.endsWith(site)) {
    clean = clean.slice(0, -site.length).replace(/[\s·,]+$/, "").trim();
  }
  return clean.slice(0, 240);
}

export function mediatorMention(name: string, website: string): string {
  const clean = mediatorNameOnly(name, website);
  const site = website.trim();
  if (!clean) return site;
  if (!site || clean.includes(site)) return clean;
  return `${clean} · ${site}`;
}

export function quoteVatMention(vatExempt: boolean): string {
  return vatExempt ? "TVA non applicable, art. L.233-3 du CIBS" : "TVA 20 % incluse dans le total TTC.";
}

export function documentSettingsFromSignup(input: {
  legalStatus: string;
  vatFranchise: boolean;
  mediatorName: string;
  mediatorWebsite: string;
}): DocumentSettings {
  const legalForm = legalFormFromStatus(input.legalStatus);
  return {
    ...DEFAULT_DOCUMENT_SETTINGS,
    legalForm,
    showEi: showEiFor(legalForm),
    vatFranchise: input.vatFranchise,
    mediator: mediatorNameOnly(input.mediatorName, input.mediatorWebsite),
    mediatorWebsite: input.mediatorWebsite.trim().slice(0, 240),
  };
}
