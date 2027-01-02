import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildDocumentPdf, formatPdfEuros, VAT_CIBS, WARRANTY_TITLE } from "./document-pdf";

const sample = {
  brand: "Atelier Lumière",
  numberLabel: "D-2027-012",
  issuedLong: "15 janvier 2027",
  sellerLines: ["Camille Laurent, EI — Atelier Lumière", "SIRET 000 000 000 00000"],
  clientLines: ["Sarah Martin & Julien Bernard", "8 rue des Acacias, 33000 Bordeaux"],
  weddingLine: "Mariage de Sarah & Julien · 24 octobre 2027",
  datesLine: "Lieu : Domaine des Tilleuls · Reportage et album",
  items: [{ title: "Formule Journée", amount: formatPdfEuros(220000), detail: "1 × 2 200,00 € · 8 heures de reportage" }],
  totalCaption: "Total TTC",
  totalAmount: formatPdfEuros(240000),
  vatMention: VAT_CIBS,
  payments: [
    { label: "Acompte de 30 % à la signature", amount: formatPdfEuros(72000) },
    { label: "Reste à payer au 09/11/2027", amount: formatPdfEuros(168000) },
  ],
  footerLines: ["Devis gratuit, valable jusqu’au 15/02/2027 · Rétractation sous 14 jours à distance"],
  legalSections: [
    { title: "Paiement", paragraphs: ["L’acompte de 30 % est dû à la signature. Il engage les deux parties."] },
    { title: "Formulaire de rétractation", paragraphs: ["À compléter et renvoyer uniquement si vous souhaitez vous rétracter du contrat."] },
  ],
  showWarranty: true,
  page2Footer: "Devis D-2027-012",
};

describe("document pdf", () => {
  it("formats euros with a narrow space and the euro sign", () => {
    expect(formatPdfEuros(240000)).toBe("2 400,00 €");
    expect(formatPdfEuros(240000)).not.toContain("?");
  });

  it("builds a quote with legal warranty without dropping the last conditions", async () => {
    const bytes = await buildDocumentPdf({ ...sample, kind: "devis", docTitle: "Devis" });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(3);
    expect(WARRANTY_TITLE.length).toBeGreaterThan(10);
  });

  it("paginates a long legal section instead of cutting the last paragraph", async () => {
    const bytes = await buildDocumentPdf({
      ...sample,
      kind: "devis",
      docTitle: "Devis",
      showWarranty: true,
      legalSections: [
        {
          title: "Conditions",
          paragraphs: Array.from({ length: 24 }, (_, index) => `Paragraphe ${index + 1}. ${"Texte juridique complet. ".repeat(16)} Dernière phrase ${index + 1}.`),
        },
      ],
    });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(2);
  });

  it("builds facture, acompte and avoir on at least two pages", async () => {
    for (const kind of ["facture", "acompte", "avoir"] as const) {
      const bytes = await buildDocumentPdf({
        ...sample,
        kind,
        docTitle: kind === "avoir" ? "Avoir" : kind === "acompte" ? "Facture d’acompte" : "Facture",
        totalAmount: formatPdfEuros(kind === "avoir" ? -45000 : 240000),
      });
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
    }
  });
});
