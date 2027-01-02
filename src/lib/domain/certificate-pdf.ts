import { readFileSync } from "node:fs";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { wrapPdfText } from "@/lib/domain/pdf-wrap";

export type CertificateInput = {
  documentName: string;
  sha256: string;
  signerName: string;
  signedAt: string;
  ip: string;
  userAgent: string;
};

export async function certificatePdf(input: CertificateInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const dir = join(process.cwd(), "src/lib/domain/fonts");
  const regular = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Regular.ttf"))), { subset: true });
  const light = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Light.ttf"))), { subset: true });
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const width = pageWidth - margin * 2;
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 64;
  const ink = rgb(0.122, 0.165, 0.133);
  const lines = [
    "RINGLINK — certificat de signature",
    "Signature électronique simple (eIDAS SES).",
    "Ce document n'est pas une signature avancée ni qualifiée.",
    "",
    `Document : ${input.documentName}`,
    `Empreinte SHA-256 :`,
    input.sha256.slice(0, 32),
    input.sha256.slice(32),
    `Signataire : ${input.signerName}`,
    `Signé le : ${input.signedAt}`,
    `Adresse IP : ${input.ip || "non fournie"}`,
    `Navigateur : ${input.userAgent || "non fourni"}`,
  ];
  for (const [index, source] of lines.entries()) {
    const font = index === 0 ? regular : light;
    const size = index === 0 ? 16 : 11;
    for (const line of wrapPdfText(font, source, size, width)) {
      if (y < 56) {
        page = pdf.addPage([pageWidth, pageHeight]);
        y = pageHeight - 64;
      }
      if (line) page.drawText(line, { x: margin, y, size, font, color: ink });
      y -= line ? size + 8 : 12;
    }
  }
  return pdf.save();
}
