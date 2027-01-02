import { readFileSync } from "node:fs";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildContractPdf } from "./contract-pdf";
import { certificatePdf } from "./certificate-pdf";
import { buildDocumentPdf, formatPdfEuros } from "./document-pdf";
import { pdfLinesFit, wrapPdfText } from "./pdf-wrap";
import { unicodeTextPdf } from "./unicode-text-pdf";

const SAMPLE = "éèàç’«»—";
const HASH = "ab".repeat(32);
const AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.224 Safari/537.36 RinglinkProof/1.0";

async function jost() {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const dir = join(process.cwd(), "src/lib/domain/fonts");
  const regular = await pdf.embedFont(new Uint8Array(readFileSync(join(dir, "Jost-Regular.ttf"))), { subset: true });
  return regular;
}

describe("PDF Unicode", () => {
  it("rend éèàç’«»— sans déborder", async () => {
    const font = await jost();
    const width = 595.28 - 96;
    const lines = wrapPdfText(font, `${SAMPLE} ${HASH} ${AGENT}`, 11, width);
    expect(lines.join("")).toContain("é");
    expect(pdfLinesFit(font, lines, 11, width)).toBe(true);
    expect(lines.length).toBeGreaterThan(2);

    const proof = await certificatePdf({
      documentName: `Contrat ${SAMPLE}`,
      sha256: HASH,
      signerName: `Léa ${SAMPLE}`,
      signedAt: "2 janvier 2027",
      ip: "127.0.0.1",
      userAgent: AGENT,
    });
    const contract = await buildContractPdf({
      brand: `Atelier ${SAMPLE}`,
      title: "Contrat de prestation",
      body: `${SAMPLE}\nEmpreinte ${HASH}\n${AGENT}`,
      footer: `Signature électronique ${SAMPLE}`,
    });
    const quote = await buildDocumentPdf({
      kind: "devis",
      brand: `Atelier ${SAMPLE}`,
      docTitle: "Devis",
      numberLabel: "D-2027-001",
      issuedLong: "2 janvier 2027",
      sellerLines: [`Camille ${SAMPLE}`],
      clientLines: [`Sarah ${SAMPLE}`],
      weddingLine: `Mariage ${SAMPLE}`,
      datesLine: SAMPLE,
      items: [{ title: "Reportage", amount: formatPdfEuros(7000), detail: `1 × ${formatPdfEuros(8000)}\nRemise −${formatPdfEuros(1000)}` }],
      totalCaption: "Total TTC",
      totalAmount: formatPdfEuros(7000),
      discountLabel: `Remise ${formatPdfEuros(1000)}`,
      vatMention: "TVA non applicable, art. 293 B du CGI",
      payments: [{ label: "Acompte", amount: formatPdfEuros(2100) }],
      footerLines: [SAMPLE],
      legalSections: [{ title: "Cession", paragraphs: [SAMPLE] }],
      showWarranty: false,
      page2Footer: "Devis D-2027-001",
    });
    const plain = await unicodeTextPdf([SAMPLE, HASH, AGENT]);
    for (const bytes of [proof, contract, quote, plain]) {
      const raw = new TextDecoder("latin1").decode(bytes);
      expect(raw.startsWith("%PDF")).toBe(true);
      expect(raw).not.toContain("/WinAnsiEncoding");
      expect(raw).not.toContain("/BaseFont /Helvetica");
      const loaded = await PDFDocument.load(bytes);
      expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);
    }
  });
});
