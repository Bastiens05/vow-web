import { frenchDateToIso } from "./french-date";
import { eurosToCents } from "./money";
import { isQuoteStatus, type QuoteStatus } from "./quotes";
import { normalizeEmail } from "./validation";

export const IMPORT_FIELDS = [
  "partner_one",
  "partner_one_last",
  "partner_two",
  "partner_two_last",
  "couple_email",
  "wedding_date",
  "venue_name",
  "venue_city",
  "quote_title",
  "quote_amount",
  "quote_status",
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number];

export const IMPORT_FIELD_LABELS: Record<ImportField, string> = {
  partner_one: "Prénom du premier partenaire",
  partner_one_last: "Nom du premier partenaire",
  partner_two: "Prénom du second partenaire",
  partner_two_last: "Nom du second partenaire",
  couple_email: "E-mail du couple",
  wedding_date: "Date du mariage",
  venue_name: "Lieu",
  venue_city: "Ville",
  quote_title: "Titre du devis",
  quote_amount: "Montant du devis",
  quote_status: "Statut du devis",
};

const HEADER_ALIASES: Record<ImportField, string[]> = {
  partner_one: ["partner_one", "prenom 1", "prénom 1", "prenom marie", "prénom mariée", "first name", "bride", "mariee", "mariée"],
  partner_one_last: ["partner_one_last", "nom 1", "nom mariee", "nom mariée", "last name 1"],
  partner_two: ["partner_two", "prenom 2", "prénom 2", "prenom marie", "prénom marié", "groom", "marie"],
  partner_two_last: ["partner_two_last", "nom 2", "nom marie", "nom marié", "last name 2"],
  couple_email: ["email", "e-mail", "mail", "courriel", "couple_email", "client email", "email client"],
  wedding_date: ["date", "wedding_date", "date mariage", "date du mariage", "wedding date", "jour"],
  venue_name: ["lieu", "venue", "venue_name", "salle", "location"],
  venue_city: ["ville", "city", "venue_city"],
  quote_title: ["devis", "quote", "titre devis", "prestation", "formule"],
  quote_amount: ["montant", "amount", "prix", "total", "quote_amount", "montant devis"],
  quote_status: ["statut", "status", "statut devis", "quote_status"],
};

export type ColumnMapping = Partial<Record<ImportField, number>>;

export type ParsedCsv = {
  headers: string[];
  rows: string[][];
  separator: "," | ";";
};

export type MappedImportRow = {
  line: number;
  partnerOne: string;
  partnerOneLast: string;
  partnerTwo: string;
  partnerTwoLast: string;
  email: string;
  weddingDate: string | null;
  venueName: string;
  venueCity: string;
  quoteTitle: string;
  quoteAmountCents: number | null;
  quoteStatus: QuoteStatus | null;
  error: string | null;
};

export type ExistingWeddingRef = {
  id: string;
  email: string;
  weddingDate: string | null;
};

export type ImportPreviewRow = MappedImportRow & {
  action: "create" | "attach" | "skip";
  weddingId: string | null;
};

export function parseCsv(text: string): ParsedCsv {
  const cleaned = text.replace(/^\uFEFF/, "");
  const lines = cleaned.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return { headers: [], rows: [], separator: "," };
  const separator: "," | ";" = lines[0]!.includes(";") ? ";" : ",";
  const headers = splitCsvLine(lines[0]!, separator);
  const rows = lines.slice(1).map((line) => splitCsvLine(line, separator));
  return { headers, rows, separator };
}

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalized = headers.map((header) => fold(header));
  for (const field of IMPORT_FIELDS) {
    const aliases = HEADER_ALIASES[field].map(fold);
    const index = normalized.findIndex((header) => aliases.includes(header) || aliases.some((alias) => header.includes(alias)));
    if (index >= 0 && mapping[field] === undefined) mapping[field] = index;
  }
  return mapping;
}

export function mapImportRows(parsed: ParsedCsv, mapping: ColumnMapping): MappedImportRow[] {
  return parsed.rows.map((cells, index) => mapOneRow(cells, mapping, index + 2));
}

export function previewImport(rows: MappedImportRow[], existing: ExistingWeddingRef[]): ImportPreviewRow[] {
  const seen = new Map<string, string>();
  return rows.map((row) => {
    if (row.error) return { ...row, action: "skip", weddingId: null };
    const key = duplicateKey(row.email, row.weddingDate);
    const known = key ? existing.find((item) => duplicateKey(item.email, item.weddingDate) === key) : undefined;
    if (known) return { ...row, action: "attach", weddingId: known.id };
    if (key && seen.has(key)) return { ...row, action: "attach", weddingId: seen.get(key) ?? null };
    if (key) seen.set(key, `pending:${row.line}`);
    return { ...row, action: "create", weddingId: null };
  });
}

export function duplicateKey(email: string, weddingDate: string | null): string | null {
  const clean = normalizeEmail(email);
  if (!clean || !weddingDate) return null;
  return `${clean}::${weddingDate}`;
}

export function parseQuoteStatus(value: string): QuoteStatus | null {
  const folded = fold(value);
  if (!folded) return "draft";
  if (["draft", "brouillon"].includes(folded)) return "draft";
  if (["sent", "envoye", "envoyé", "en attente"].includes(folded)) return "sent";
  if (["accepted", "accepte", "accepté", "signe", "signé", "signed"].includes(folded)) return "accepted";
  if (["refused", "refuse", "refusé"].includes(folded)) return "refused";
  if (["invoiced", "facture", "facturé"].includes(folded)) return "invoiced";
  return isQuoteStatus(folded) ? folded : null;
}

export function importReportSummary(rows: ImportPreviewRow[]) {
  return {
    created: rows.filter((row) => row.action === "create").length,
    attached: rows.filter((row) => row.action === "attach").length,
    skipped: rows.filter((row) => row.action === "skip").length,
    quotes: rows.filter((row) => row.action !== "skip" && row.quoteAmountCents !== null).length,
  };
}

function mapOneRow(cells: string[], mapping: ColumnMapping, line: number): MappedImportRow {
  const partnerOne = cell(cells, mapping.partner_one);
  const partnerTwo = cell(cells, mapping.partner_two);
  const email = normalizeEmail(cell(cells, mapping.couple_email));
  const dateRaw = cell(cells, mapping.wedding_date);
  const weddingDate = dateRaw ? frenchDateToIso(dateRaw) ?? isoLoose(dateRaw) : null;
  const amountRaw = cell(cells, mapping.quote_amount);
  const quoteAmountCents = amountRaw ? parseAmount(amountRaw) : null;
  const statusRaw = cell(cells, mapping.quote_status);
  const quoteStatus = amountRaw || statusRaw ? parseQuoteStatus(statusRaw) : null;
  let error: string | null = null;
  if (partnerOne.length < 2 || partnerTwo.length < 2) error = "Indiquez les deux prénoms.";
  else if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) error = "E-mail invalide.";
  else if (dateRaw && !weddingDate) error = "Date de mariage illisible.";
  else if (amountRaw && quoteAmountCents === null) error = "Montant de devis illisible.";
  else if ((amountRaw || statusRaw) && quoteStatus === null) error = "Statut de devis inconnu.";
  return {
    line,
    partnerOne,
    partnerOneLast: cell(cells, mapping.partner_one_last),
    partnerTwo,
    partnerTwoLast: cell(cells, mapping.partner_two_last),
    email,
    weddingDate,
    venueName: cell(cells, mapping.venue_name),
    venueCity: cell(cells, mapping.venue_city),
    quoteTitle: cell(cells, mapping.quote_title) || "Devis importé",
    quoteAmountCents,
    quoteStatus,
    error,
  };
}

function parseAmount(value: string): number | null {
  const cleaned = value.replace(/[€\s]/g, "").replace(".", ",");
  return eurosToCents(cleaned);
}

function isoLoose(value: string): string | null {
  const dotted = /^(\d{2})[.\-](\d{2})[.\-](\d{4})$/.exec(value.trim());
  if (!dotted) return frenchDateToIso(value);
  return frenchDateToIso(`${dotted[1]}/${dotted[2]}/${dotted[3]}`);
}

function cell(cells: string[], index: number | undefined): string {
  if (index === undefined) return "";
  return (cells[index] ?? "").trim();
}

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
}

function splitCsvLine(line: string, sep: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === sep && !quoted) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}
