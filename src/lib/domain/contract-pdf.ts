import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { wrapPdfText } from "@/lib/domain/pdf-wrap";

const INK = rgb(0.122, 0.165, 0.133);
const MUTED = rgb(0.373, 0.431, 0.396);
const SAGE = rgb(0.42, 0.498, 0.384);

export async function buildContractPdf(input: {
  brand: string;
  title: string;
  body: string;
  footer: string;
}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const dir = join(process.cwd(), "src/lib/domain/fonts");
  const regular = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Regular.ttf"))), { subset: true });
  const light = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Light.ttf"))), { subset: true });
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 56;
  for (const line of wrapPdfText(regular, input.brand, 11, pageWidth - margin * 2)) {
    page.drawText(line, { x: margin, y, size: 11, font: regular, color: SAGE });
    y -= 16;
  }
  y -= 12;
  for (const line of wrapPdfText(regular, input.title, 18, pageWidth - margin * 2)) {
    page.drawText(line, { x: margin, y, size: 18, font: regular, color: INK });
    y -= 24;
  }
  y -= 4;
  const paragraphs = input.body.split(/\n/);
  for (const paragraph of paragraphs) {
    const lines = wrapPdfText(light, paragraph, 10, pageWidth - margin * 2);
    for (const text of lines) {
      if (y < 64) {
        page = pdf.addPage([pageWidth, pageHeight]);
        y = pageHeight - 56;
      }
      if (text) page.drawText(text, { x: margin, y, size: 10, font: light, color: INK });
      y -= text ? 14 : 10;
    }
  }
  const footerLines = wrapPdfText(light, input.footer, 8, pageWidth - margin * 2);
  footerLines.forEach((line, index) => {
    page.drawText(line, { x: margin, y: 36 - index * 10, size: 8, font: light, color: MUTED });
  });
  return pdf.save();
}
