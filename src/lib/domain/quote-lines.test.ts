import { describe, expect, it } from "vitest";
import {
  balanceDueOn,
  defaultQuoteSchedule,
  depositCentsFromQuote,
  formatLineDiscountNote,
  formatQuoteLineAmount,
  quoteLineDisplayLines,
  legacyQuoteLine,
  lineNetCents,
  linesOrLegacy,
  quoteValidUntil,
  parseQuoteLinesFromForm,
  quoteLinesSubtotalCents,
  quoteTotals,
  vatMentionForRegime,
} from "./quote-lines";
import { formatEuros } from "./money";

describe("lignes de devis", () => {
  it("calcule le net après remise et ignore une option non retenue", () => {
    expect(lineNetCents({ quantity: 2, unitPriceCents: 10000, discountPercent: 10 })).toBe(18000);
    const total = quoteLinesSubtotalCents([
      {
        kind: "service",
        title: "Reportage",
        description: "",
        quantity: 1,
        unitPriceCents: 200000,
        discountPercent: 0,
        optional: false,
        selected: true,
      },
      {
        kind: "option",
        title: "Album",
        description: "",
        quantity: 1,
        unitPriceCents: 40000,
        discountPercent: 0,
        optional: true,
        selected: false,
      },
      {
        kind: "copyright",
        title: "Cession de droits d'auteur",
        description: "Usage privé",
        quantity: 1,
        unitPriceCents: 0,
        discountPercent: 0,
        optional: false,
        selected: true,
      },
    ]);
    expect(total).toBe(200000);
  });

  it("calcule l'acompte en pourcentage ou en montant", () => {
    expect(depositCentsFromQuote({ totalCents: 200000, depositKind: "percent", depositValue: 30 })).toBe(60000);
    expect(depositCentsFromQuote({ totalCents: 200000, depositKind: "amount", depositValue: 50000 })).toBe(50000);
  });

  it("place le solde à J-30", () => {
    expect(balanceDueOn("2027-06-12", "2027-01-02")).toBe("2027-05-13");
    const schedule = defaultQuoteSchedule({
      totalCents: 200000,
      depositKind: "percent",
      depositValue: 30,
      weddingDate: "2027-06-12",
      issuedOn: "2027-01-02",
    });
    expect(schedule[0]?.amountCents).toBe(60000);
    expect(schedule[1]?.dueOn).toBe("2027-05-13");
    expect(schedule[1]?.amountCents).toBe(140000);
  });

  it("affiche la mention TVA du régime", () => {
    expect(vatMentionForRegime({ vatExempt: true, vatRate: 0, mention: "cgi" })).toContain("293 B");
    expect(vatMentionForRegime({ vatExempt: false, vatRate: 20, mention: "cibs" })).toBe("TVA 20 % incluse");
  });

  it("lit les lignes d'un formulaire, y compris une ligne générique", () => {
    const form = new FormData();
    form.append("line_title", "Reportage");
    form.append("line_description", "Journée");
    form.append("line_quantity", "1");
    form.append("line_price", "1800");
    form.append("line_discount", "0");
    form.append("line_kind", "service");
    form.append("line_optional", "0");
    form.append("line_catalog", "");
    form.append("line_title", "Mention libre");
    form.append("line_description", "");
    form.append("line_quantity", "1");
    form.append("line_price", "0");
    form.append("line_discount", "0");
    form.append("line_kind", "generic");
    form.append("line_optional", "0");
    form.append("line_catalog", "");
    const lines = parseQuoteLinesFromForm(form);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.kind).toBe("generic");
    expect(quoteLinesSubtotalCents(lines)).toBe(180000);
  });

  it("garde le prix unitaire distinct du total quand la quantité dépasse 1", () => {
    const line = {
      kind: "service" as const,
      title: "Heures",
      description: "",
      quantity: 2,
      unitPriceCents: 10000,
      discountPercent: 0,
      discountCents: 0,
      optional: false,
      selected: true,
    };
    expect(formatQuoteLineAmount(line, formatEuros)).toBe(`2 × ${formatEuros(10000)} = ${formatEuros(20000)}`);
    expect(formatQuoteLineAmount(line, formatEuros)).not.toContain("2 × 200");
  });

  it("additionne les remises de ligne en % et en €, puis la remise globale", () => {
    const lines = [
      {
        kind: "service" as const,
        title: "Heures",
        description: "",
        quantity: 2,
        unitPriceCents: 10000,
        discountPercent: 10,
        discountCents: 0,
        optional: false,
        selected: true,
      },
      {
        kind: "service" as const,
        title: "Déplacement",
        description: "",
        quantity: 1,
        unitPriceCents: 5000,
        discountPercent: 0,
        discountCents: 1000,
        optional: false,
        selected: true,
      },
    ];
    const percent = quoteTotals(lines, { kind: "percent", value: 10 });
    expect(percent.lineDiscountCents).toBe(3000);
    expect(percent.afterLinesCents).toBe(22000);
    expect(percent.globalDiscountCents).toBe(2200);
    expect(percent.discountCents).toBe(5200);
    expect(percent.totalCents).toBe(19800);
    const amount = quoteTotals(lines, { kind: "amount", value: 2000 });
    expect(amount.discountCents).toBe(5000);
    expect(amount.totalCents).toBe(20000);
    expect(depositCentsFromQuote({ totalCents: amount.totalCents, depositKind: "percent", depositValue: 30 })).toBe(6000);
  });

  it("reprend le montant d'un ancien devis et une validité de 30 jours", () => {
    const lines = linesOrLegacy([], "Reportage", 180000);
    expect(lines).toEqual([legacyQuoteLine("Reportage", 180000)]);
    expect(quoteTotals(lines).totalCents).toBe(180000);
    expect(quoteValidUntil(null, "2027-01-02T10:00:00Z")).toBe("2027-02-01");
    expect(quoteValidUntil("2027-03-15", "2027-01-02")).toBe("2027-03-15");
  });

  it("explique la remise d'une ligne sous son total", () => {
    expect(formatLineDiscountNote({ discountPercent: 10, discountCents: 0 }, formatEuros)).toBe("−10 %");
    expect(formatLineDiscountNote({ discountPercent: 0, discountCents: 5000 }, formatEuros)).toBe(`−${formatEuros(5000)}`);
  });

  it("affiche la remise de ligne sous le prix, avec le total net", () => {
    const lines = quoteLineDisplayLines(
      {
        kind: "service",
        title: "Reportage",
        description: "",
        quantity: 1,
        unitPriceCents: 8000,
        discountPercent: 0,
        discountCents: 1000,
        optional: false,
        selected: true,
      },
      formatEuros,
    );
    expect(lines[0]).toBe(`1 × ${formatEuros(8000)}`);
    expect(lines[1]).toBe(`Remise −${formatEuros(1000)}`);
    expect(lines[2]).toBe(formatEuros(7000));
  });
});
