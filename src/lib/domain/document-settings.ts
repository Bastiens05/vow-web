export const DOCUMENT_SETTINGS_TITLE = "__ringlink_documents__";

export type DocumentSettings = {
  legalForm: "ei" | "micro" | "societe";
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
      legalForm: parsed.legalForm === "ei" || parsed.legalForm === "societe" ? parsed.legalForm : "micro",
      vatMention: parsed.vatMention === "cgi" ? "cgi" : "cibs",
    };
  } catch {
    return { ...DEFAULT_DOCUMENT_SETTINGS };
  }
}

export function sellerIdentityLine(personName: string, brand: string, showEi: boolean): string {
  const person = personName.trim();
  const company = brand.trim() || "Prestataire";
  const ei = showEi ? ", EI" : "";
  if (!person || person === company) return `${company}${ei}`;
  return `${person}${ei} — ${company}`;
}
