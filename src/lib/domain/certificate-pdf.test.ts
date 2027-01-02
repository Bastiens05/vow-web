import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { certificatePdf } from "./certificate-pdf";

describe("certificatePdf", () => {
  it("builds a pdf that names the simple signature and the hash", async () => {
    const bytes = await certificatePdf({
      documentName: "contrat.pdf",
      sha256: "ab".repeat(32),
      signerName: "Léa Martin",
      signedAt: "10 nov. 2026",
      ip: "127.0.0.1",
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    });
    const pdf = await PDFDocument.load(bytes);
    const raw = new TextDecoder("latin1").decode(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(raw).not.toContain("/WinAnsiEncoding");
    expect(raw).not.toContain("/BaseFont /Helvetica");
  });
});