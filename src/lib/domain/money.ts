export function documentNumber(kind: "D" | "F", year: number, sequence: number): string {
  return `${kind}-${year}-${String(sequence).padStart(3, "0")}`;
}

export function eurosToCents(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  if (!Number.isFinite(cents) || cents < 0) return null;
  return cents;
}

export function formatEuros(cents: number): string {
  return (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

/** Whole euros read as « 2 500 € ». Cents stay visible when they are not zero. */
export function formatBudgetEuros(cents: number): string {
  const whole = cents % 100 === 0;
  const text = (cents / 100).toLocaleString("fr-FR", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
  return `${text}\u00a0€`;
}

const WIN_ANSI: Record<string, number> = {
  "€": 0x80,
  "‚": 0x82,
  "ƒ": 0x83,
  "„": 0x84,
  "…": 0x85,
  "†": 0x86,
  "‡": 0x87,
  "ˆ": 0x88,
  "‰": 0x89,
  "Š": 0x8a,
  "‹": 0x8b,
  "Œ": 0x8c,
  "Ž": 0x8e,
  "‘": 0x91,
  "’": 0x92,
  "“": 0x93,
  "”": 0x94,
  "•": 0x95,
  "–": 0x96,
  "—": 0x97,
  "˜": 0x98,
  "™": 0x99,
  "š": 0x9a,
  "›": 0x9b,
  "œ": 0x9c,
  "ž": 0x9e,
  "Ÿ": 0x9f,
};

export function normalizePdfText(value: string): string {
  return value
    .replace(/[\u00A0\u202F\u2007\u2008\u2009\u200A]/g, " ")
    .replace(/[\u2011\u2010]/g, "-")
    .replace(/\u2019/g, "'")
    .replace(/\u2018/g, "'");
}

function winAnsiCode(char: string): number | null {
  if (WIN_ANSI[char] !== undefined) return WIN_ANSI[char];
  const code = char.charCodeAt(0);
  if (code >= 32 && code <= 126) return code;
  if (code >= 160 && code <= 255) return code;
  return null;
}

function pdfText(value: string): string {
  let out = "";
  for (const char of normalizePdfText(value)) {
    const code = winAnsiCode(char);
    if (code === null) {
      out += "?";
      continue;
    }
    if (code === 0x28 || code === 0x29 || code === 0x5c) out += `\\${String.fromCharCode(code)}`;
    else if (code >= 32 && code <= 126) out += String.fromCharCode(code);
    else out += `\\${code.toString(8).padStart(3, "0")}`;
  }
  return `(${out})`;
}

export function wrapPdfLines(lines: readonly string[], width = 78): string[] {
  const wrapped: string[] = [];
  for (const line of lines) {
    const clean = normalizePdfText(line);
    if (clean.length <= width) {
      wrapped.push(clean);
      continue;
    }
    let rest = clean;
    while (rest.length > width) {
      let cut = rest.lastIndexOf(" ", width);
      if (cut < Math.floor(width / 2)) cut = width;
      wrapped.push(rest.slice(0, cut).trimEnd());
      rest = rest.slice(cut).trimStart();
    }
    if (rest) wrapped.push(rest);
  }
  return wrapped;
}

export function textPdf(lines: string[]): Uint8Array {
  const wrapped = wrapPdfLines(lines);
  const commands = ["BT", "/F1 11 Tf", "50 790 Td"];
  wrapped.forEach((line, index) => {
    commands.push(index === 0 ? `${pdfText(line)} Tj` : `0 -16 Td ${pdfText(line)} Tj`);
  });
  commands.push("ET");
  const stream = commands.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    body += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  });
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(body);
}
