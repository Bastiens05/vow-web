export type PennylaneRow = {
  kind: "facture" | "devis" | "avoir";
  numberLabel: string;
  number: number;
  issuedOn: string;
  client: string;
  amountCents: number;
};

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

function headerIndex(headers: string[], names: string[]): number {
  return headers.findIndex((header) => names.includes(header));
}

export function parsePennylaneCsv(text: string): PennylaneRow[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = splitCsvLine(lines[0], sep).map((header) => header.toLowerCase());
  const numberAt = headerIndex(headers, ["numéro", "numero", "number", "invoice_number", "n°"]);
  const dateAt = headerIndex(headers, ["date", "issued_on", "date d'émission", "date emission"]);
  const clientAt = headerIndex(headers, ["client", "customer", "nom"]);
  const amountAt = headerIndex(headers, ["montant", "amount", "total", "total ttc", "amount_cents"]);
  const kindAt = headerIndex(headers, ["type", "kind", "document"]);
  if (numberAt < 0 || amountAt < 0) return [];
  const rows: PennylaneRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line, sep);
    const numberLabel = cells[numberAt] ?? "";
    const digits = numberLabel.match(/(\d+)(?!.*\d)/);
    const number = digits ? Number(digits[1]) : NaN;
    const rawAmount = (cells[amountAt] ?? "").replace(/\s/g, "").replace(",", ".");
    const amount = Number(rawAmount);
    if (!Number.isInteger(number) || !Number.isFinite(amount)) continue;
    const kindRaw = (kindAt >= 0 ? cells[kindAt] : "facture").toLowerCase();
    const kind = kindRaw.includes("devis") || kindRaw.includes("quote") ? "devis" : kindRaw.includes("avoir") || kindRaw.includes("credit") ? "avoir" : "facture";
    rows.push({
      kind,
      numberLabel,
      number,
      issuedOn: dateAt >= 0 ? cells[dateAt] ?? "" : "",
      client: clientAt >= 0 ? cells[clientAt] ?? "" : "",
      amountCents: Math.round(amount * (rawAmount.includes(".") || rawAmount.includes(",") || Math.abs(amount) < 1000 ? 100 : 1)),
    });
  }
  return rows;
}

export function lastPennylaneNumber(rows: PennylaneRow[], kind: "facture" | "devis" = "facture"): number {
  return rows.filter((row) => row.kind === kind || (kind === "facture" && row.kind === "avoir")).reduce((max, row) => Math.max(max, row.number), 0);
}

export function nextInvoiceNumberCheck(input: { requested: number; lastIssued: number; lastImported: number }): string | null {
  if (!Number.isInteger(input.requested) || input.requested < 1) return "Indiquez un numéro entier.";
  const floor = Math.max(input.lastIssued, input.lastImported);
  if (input.requested <= floor) return `Le prochain numéro doit suivre ${floor}, sans trou ni retour en arrière.`;
  if (input.requested !== floor + 1) return `Le prochain numéro doit être ${floor + 1}, sans trou.`;
  return null;
}
