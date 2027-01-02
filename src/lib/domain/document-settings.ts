export const DOCUMENT_SETTINGS_TITLE = "__ringlink_documents__";

export type DocumentSettings = {
  legalForm: "ei" | "micro" | "societe" | "eurl" | "sasu" | "sarl" | "sas";
  showEi: boolean;
  vatFranchise: boolean;
  vatMention: "cibs" | "cgi";
  insurance: string;
  eSign: boolean;
  openTracking: boolean;
  autoSchedule: boolean;
  cgvAnnex: boolean;
  albumExclusion: boolean;
  showGuarantee: boolean;
  depositPercent: number;
  mediator: string;
  mediatorWebsite: string;
};

export const DEFAULT_DOCUMENT_SETTINGS: DocumentSettings = {
  legalForm: "micro",
  showEi: true,
  vatFranchise: true,
  vatMention: "cibs",
  insurance: "",
  eSign: true,
  openTracking: true,
  autoSchedule: true,
  cgvAnnex: true,
  albumExclusion: false,
  showGuarantee: true,
  depositPercent: 30,
  mediator: "",
  mediatorWebsite: "",
};

export function parseDocumentSettings(raw: string | null | undefined): DocumentSettings {
  if (!raw) return { ...DEFAULT_DOCUMENT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<DocumentSettings>;
    return {
      ...DEFAULT_DOCUMENT_SETTINGS,
      ...parsed,
      albumExclusion: parsed.albumExclusion === true,
      showGuarantee: parsed.showGuarantee !== false,
      depositPercent: [20, 30, 40].includes(Number(parsed.depositPercent)) ? Number(parsed.depositPercent) : 30,
      mediator: typeof parsed.mediator === "string" ? parsed.mediator.slice(0, 240) : "",
      mediatorWebsite: typeof parsed.mediatorWebsite === "string" ? parsed.mediatorWebsite.slice(0, 240) : "",
      legalForm:
        parsed.legalForm === "ei" ||
        parsed.legalForm === "societe" ||
        parsed.legalForm === "eurl" ||
        parsed.legalForm === "sasu" ||
        parsed.legalForm === "sarl" ||
        parsed.legalForm === "sas"
          ? parsed.legalForm
          : "micro",
      vatMention: parsed.vatMention === "cgi" ? "cgi" : "cibs",
    };
  } catch {
    return { ...DEFAULT_DOCUMENT_SETTINGS };
  }
}

export function sellerIdentityLine(personName: string, brand: string, showEi: boolean, legalLabel = ""): string {
  const person = personName.trim();
  const company = brand.trim() || "Prestataire";
  const suffix = legalLabel && legalLabel !== "EI micro-entrepreneur" && legalLabel !== "EI au réel" ? `, ${legalLabel}` : showEi ? ", EI" : "";
  if (!person || person === company) return `${company}${suffix}`;
  return `${person}${suffix} — ${company}`;
}
