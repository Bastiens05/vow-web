import { describe, expect, it } from "vitest";
import { documentNumber, eurosToCents, formatBudgetEuros, formatEuros, normalizePdfText, textPdf, wrapPdfLines } from "./money";

describe("money", () => {
  it("numbers documents per vendor and reads euros", () => {
    expect(documentNumber("D", 2026, 4)).toBe("D-2026-004");
    expect(eurosToCents("1 250,50")).toBe(125050);
    expect(formatEuros(150000)).toContain("1");
    expect(formatBudgetEuros(250_000)).toMatch(/2\s500\s€/);
    expect(formatBudgetEuros(250_000)).not.toContain(",00");
  });

  it("builds a pdf", () => {
    expect(new TextDecoder().decode(textPdf(["Devis D-2026-001"])).startsWith("%PDF-1.4")).toBe(true);
  });

  it("keeps French accents, the euro sign and wrapped indemnity lines", () => {
    expect(normalizePdfText("3\u202f000,00\u00a0€")).toBe("3 000,00 €");
    const pdf = new TextDecoder().decode(textPdf([
      "Date d'émission : 20 décembre 2026",
      "Émetteur : Studio",
      formatEuros(300_000),
      "Pénalités de retard : trois fois le taux d'intérêt légal.",
      "Indemnité forfaitaire pour frais de recouvrement : 40 €.",
    ]));
    expect(pdf).toContain("WinAnsiEncoding");
    expect(pdf).toContain("\\351");
    expect(pdf).toContain("\\311");
    expect(pdf).toContain("\\200");
    expect(pdf).not.toContain("d?cembre");
    expect(pdf).not.toContain("3?");
    expect(wrapPdfLines(["Indemnité forfaitaire pour frais de recouvrement : 40 €."])[0]).toContain("40 €");
  });
});

