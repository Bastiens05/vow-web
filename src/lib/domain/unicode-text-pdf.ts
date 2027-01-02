import { readFileSync } from "node:fs";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { wrapPdfText } from "@/lib/domain/pdf-wrap";

export async function unicodeTextPdf(lines: string[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const dir = join(process.cwd(), "src/lib/domain/fonts");
  const font = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Regular.ttf"))), { subset: true });
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const width = pageWidth - margin * 2;
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 56;
  for (const source of lines) {
    for (const line of wrapPdfText(font, source, 11, width)) {
      if (y < 48) {
        page = pdf.addPage([pageWidth, pageHeight]);
        y = pageHeight - 56;
      }
      if (line) page.drawText(line, { x: margin, y, size: 11, font, color: rgb(0.12, 0.14, 0.13) });
      y -= line ? 16 : 10;
    }
  }
  return pdf.save();
}
