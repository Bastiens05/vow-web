import { normalizePdfText } from "@/lib/domain/money";

type Font = "sans" | "serif";

type Page = { commands: string[] };

function pdfLiteral(value: string) {
  let out = "";
  for (const char of normalizePdfText(value)) {
    const code = char.charCodeAt(0);
    if (char === "(" || char === ")" || char === "\\") out += `\\${char}`;
    else if (code >= 32 && code <= 126) out += char;
    else if (code >= 160 && code <= 255) out += `\\${code.toString(8).padStart(3, "0")}`;
    else if (char === "€") out += "\\200";
    else if (char === "’" || char === "‘") out += "'";
    else out += "?";
  }
  return `(${out})`;
}

export class EditorialPdf {
  private pages: Page[] = [{ commands: [] }];
  y = 792;

  private page() {
    return this.pages[this.pages.length - 1]!;
  }

  ensure(height: number) {
    if (this.y - height < 64) this.addPage();
  }

  addPage() {
    this.pages.push({ commands: [] });
    this.y = 792;
  }

  text(value: string, x: number, size: number, font: Font = "sans", color = "0.08 0.08 0.08") {
    const face = font === "serif" ? "/F2" : "/F1";
    this.page().commands.push(`${color} rg BT ${face} ${size} Tf ${x} ${this.y} Td ${pdfLiteral(value)} Tj ET`);
  }

  line(x1: number, x2: number, color = "0.776 0.631 0.357") {
    this.page().commands.push(`${color} RG 0.6 w ${x1} ${this.y} m ${x2} ${this.y} l S`);
  }

  gap(amount: number) {
    this.y -= amount;
  }

  build(footer: string) {
    const total = this.pages.length;
    const objects: string[] = [];
    const pageIds: number[] = [];
    const contentIds: number[] = [];
    objects.push("<< /Type /Catalog /Pages 2 0 R >>");
    objects.push("");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>");
    this.pages.forEach((page, index) => {
      const label = `${footer}  ${index + 1} / ${total}`;
      page.commands.push(`0.45 0.45 0.45 rg BT /F1 9 Tf 50 36 Td ${pdfLiteral(label)} Tj ET`);
      const stream = page.commands.join("\n");
      contentIds.push(objects.length + 1);
      objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      pageIds.push(objects.length + 1);
      objects.push("");
    });
    objects[1] = `<< /Type /Pages /Count ${total} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`;
    pageIds.forEach((id, index) => {
      objects[id - 1] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentIds[index]} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`;
    });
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
}
