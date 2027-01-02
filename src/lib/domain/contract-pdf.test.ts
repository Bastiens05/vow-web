import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildContractPdf } from "./contract-pdf";

describe("pdf contrat", () => {
  it("produit un PDF lisible", async () => {
    const bytes = await buildContractPdf({
      brand: "Atelier Lumière",
      title: "Contrat de prestation",
      body: "Entre Atelier Lumière et Inès & Paul.\nDate : 12 juin 2027.",
      footer: "Signature électronique simple",
    });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(bytes.byteLength).toBeGreaterThan(200);
  });
});
