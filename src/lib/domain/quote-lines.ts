export const QUOTE_LINE_KINDS = ["service", "option", "copyright", "generic"] as const;
export type QuoteLineKind = (typeof QUOTE_LINE_KINDS)[number];

export type QuoteLineInput = {
  id?: string;
  kind: QuoteLineKind;
  title: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  discountPercent: number;
  discountCents?: number;
  optional: boolean;
  selected: boolean;
  catalogItemId?: string | null;
};

export function isQuoteLineKind(value: string): value is QuoteLineKind {
  return (QUOTE_LINE_KINDS as readonly string[]).includes(value);
}

export function quoteLineKindLabel(kind: string): string {
  if (kind === "option") return "Option";
  if (kind === "copyright") return "Cession de droits d'auteur";
  if (kind === "generic") return "Ligne";
  return "Prestation";
}

export function lineIsOptional(line: Pick<QuoteLineInput, "kind" | "optional">): boolean {
  return line.optional || line.kind === "option";
}

export function lineGrossCents(line: Pick<QuoteLineInput, "quantity" | "unitPriceCents">): number {
  const quantity = Number.isFinite(line.quantity) ? line.quantity : 0;
  const unit = Number.isFinite(line.unitPriceCents) ? line.unitPriceCents : 0;
  return Math.max(0, Math.round(quantity * unit));
}

export function lineDiscountCents(
  line: Pick<QuoteLineInput, "quantity" | "unitPriceCents" | "discountPercent"> & { discountCents?: number },
): number {
  const gross = lineGrossCents(line);
  const percent = Math.min(100, Math.max(0, line.discountPercent || 0));
  const percentOff = Math.round(gross * (percent / 100));
  const amountOff = Math.max(0, Math.round(line.discountCents || 0));
  return Math.min(gross, percentOff + amountOff);
}

export function lineNetCents(
  line: Pick<QuoteLineInput, "quantity" | "unitPriceCents" | "discountPercent"> & { discountCents?: number },
): number {
  return Math.max(0, lineGrossCents(line) - lineDiscountCents(line));
}

export function lineCountsTowardTotal(line: QuoteLineInput): boolean {
  if (!lineIsOptional(line)) return true;
  return line.selected;
}

export function quoteLinesSubtotalCents(lines: readonly QuoteLineInput[]): number {
  return lines.filter(lineCountsTowardTotal).reduce((sum, line) => sum + lineNetCents(line), 0);
}

export function quoteLinesDiscountCents(lines: readonly QuoteLineInput[]): number {
  return lines.filter(lineCountsTowardTotal).reduce((sum, line) => sum + lineDiscountCents(line), 0);
}

export type QuoteDiscount = {
  kind: DepositKind;
  value: number;
};

export type QuoteTotals = {
  linesGrossCents: number;
  lineDiscountCents: number;
  afterLinesCents: number;
  globalDiscountCents: number;
  discountCents: number;
  totalCents: number;
};

export function globalDiscountCents(afterLinesCents: number, discount: QuoteDiscount | null | undefined): number {
  if (!discount || afterLinesCents <= 0) return 0;
  if (discount.kind === "amount") return Math.min(afterLinesCents, Math.max(0, Math.round(discount.value)));
  const percent = Math.min(100, Math.max(0, discount.value));
  return Math.round(afterLinesCents * (percent / 100));
}

/** Source unique des montants : écran, PDF du devis, contrat et facture d'acompte. */
export function quoteTotals(lines: readonly QuoteLineInput[], discount?: QuoteDiscount | null): QuoteTotals {
  const counted = lines.filter(lineCountsTowardTotal);
  const linesGrossCents = counted.reduce((sum, line) => sum + lineGrossCents(line), 0);
  const linesDiscountCents = counted.reduce((sum, line) => sum + lineDiscountCents(line), 0);
  const afterLinesCents = counted.reduce((sum, line) => sum + lineNetCents(line), 0);
  const global = globalDiscountCents(afterLinesCents, discount);
  return {
    linesGrossCents,
    lineDiscountCents: linesDiscountCents,
    afterLinesCents,
    globalDiscountCents: global,
    discountCents: linesDiscountCents + global,
    totalCents: Math.max(0, afterLinesCents - global),
  };
}

export function formatQuoteLineAmount(line: QuoteLineInput, format: (cents: number) => string): string {
  return `${line.quantity} × ${format(line.unitPriceCents)} = ${format(lineNetCents(line))}`;
}

/** Prix unitaire, total net de ligne, puis remise sous ce total. */
export function quoteLineDisplayLines(line: QuoteLineInput, format: (cents: number) => string): string[] {
  const lines = [`${line.quantity} × ${format(line.unitPriceCents)}`, format(lineNetCents(line))];
  const discount = lineDiscountCents(line);
  if (discount > 0) lines.push(`Remise −${format(discount)}`);
  return lines;
}

/** Détail PDF : le total net est déjà dans la colonne de droite, la remise vient dessous. */
export function quoteLinePdfDetail(line: QuoteLineInput, format: (cents: number) => string): string[] {
  const discount = lineDiscountCents(line);
  return [`${line.quantity} × ${format(line.unitPriceCents)}`, ...(discount > 0 ? [`Remise −${format(discount)}`] : [])];
}

export type DepositKind = "percent" | "amount";

export function depositCentsFromQuote(input: {
  totalCents: number;
  depositKind: DepositKind;
  depositValue: number;
}): number {
  if (input.totalCents <= 0) return 0;
  if (input.depositKind === "amount") {
    return Math.min(input.totalCents, Math.max(0, Math.round(input.depositValue)));
  }
  const percent = Math.min(100, Math.max(0, input.depositValue));
  return Math.round(input.totalCents * (percent / 100));
}

export type ScheduleItem = {
  kind: "acompte" | "solde" | "echeance";
  label: string;
  amountCents: number;
  dueOn: string;
};

export function defaultQuoteSchedule(input: {
  totalCents: number;
  depositKind: DepositKind;
  depositValue: number;
  weddingDate: string | null;
  issuedOn: string;
}): ScheduleItem[] {
  const deposit = depositCentsFromQuote(input);
  const rest = Math.max(0, input.totalCents - deposit);
  const balanceDue = balanceDueOn(input.weddingDate, input.issuedOn);
  const depositLabel =
    input.depositKind === "percent"
      ? `Acompte de ${input.depositValue} % à la signature`
      : "Acompte à la signature";
  return [
    { kind: "acompte", label: depositLabel, amountCents: deposit, dueOn: input.issuedOn },
    { kind: "solde", label: "Solde à J-30", amountCents: rest, dueOn: balanceDue },
  ];
}

export function balanceDueOn(weddingDate: string | null, issuedOn: string): string {
  if (!weddingDate) return issuedOn;
  const date = new Date(`${weddingDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return issuedOn;
  date.setUTCDate(date.getUTCDate() - 30);
  const iso = date.toISOString().slice(0, 10);
  return iso < issuedOn ? issuedOn : iso;
}

export function validityDate(issuedOn: string, days = 31): string {
  const date = new Date(`${issuedOn.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function vatMentionForRegime(input: { vatExempt: boolean; vatRate: number; mention: "cibs" | "cgi" }): string {
  if (input.vatExempt || input.vatRate <= 0) {
    return input.mention === "cgi" ? "TVA non applicable, art. 293 B du CGI" : "TVA non applicable, art. L.233-3 du CIBS";
  }
  return `TVA ${input.vatRate} % incluse`;
}

export function parseQuoteLinesFromForm(form: FormData): QuoteLineInput[] {
  const titles = form.getAll("line_title").map(String);
  const descriptions = form.getAll("line_description").map(String);
  const quantities = form.getAll("line_quantity").map(String);
  const prices = form.getAll("line_price").map(String);
  const discounts = form.getAll("line_discount").map(String);
  const discountAmounts = form.getAll("line_discount_amount").map(String);
  const kinds = form.getAll("line_kind").map(String);
  const optionals = form.getAll("line_optional").map(String);
  const catalogs = form.getAll("line_catalog").map(String);
  const lines: QuoteLineInput[] = [];
  for (let index = 0; index < titles.length; index += 1) {
    const title = (titles[index] ?? "").trim();
    if (title.length < 1) continue;
    const quantity = Number((quantities[index] ?? "1").replace(",", "."));
    const price = Number((prices[index] ?? "0").replace(",", "."));
    const discount = Number((discounts[index] ?? "0").replace(",", "."));
    const discountAmount = Number((discountAmounts[index] ?? "0").replace(",", "."));
    const kindRaw = kinds[index] ?? "service";
    const kind = isQuoteLineKind(kindRaw) ? kindRaw : "generic";
    lines.push({
      kind,
      title: title.slice(0, 160),
      description: (descriptions[index] ?? "").trim().slice(0, 2000),
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      unitPriceCents: Number.isFinite(price) ? Math.max(0, Math.round(price * 100)) : 0,
      discountPercent: Number.isFinite(discount) ? Math.min(100, Math.max(0, discount)) : 0,
      discountCents: Number.isFinite(discountAmount) ? Math.max(0, Math.round(discountAmount * 100)) : 0,
      optional: optionals[index] === "1" || kind === "option",
      selected: kind !== "option",
      catalogItemId: catalogs[index] || null,
    });
  }
  return lines;
}

export function legacyQuoteLine(title: string, amountCents: number): QuoteLineInput {
  return {
    kind: "service",
    title,
    description: "",
    quantity: 1,
    unitPriceCents: amountCents,
    discountPercent: 0,
    discountCents: 0,
    optional: false,
    selected: true,
  };
}

/** Ancien devis sans lignes : le montant unique devient une ligne. */
export function linesOrLegacy(lines: readonly QuoteLineInput[], title: string, amountCents: number): QuoteLineInput[] {
  return lines.length > 0 ? [...lines] : [legacyQuoteLine(title, amountCents)];
}

/** Validité affichée : date saisie, sinon 30 jours après l'émission. */
export function quoteValidUntil(validUntil: string | null | undefined, issuedOn: string): string {
  const stored = validUntil?.slice(0, 10) ?? "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(stored)) return stored;
  return validityDate(issuedOn, 30);
}

export function formatLineDiscountNote(
  line: Pick<QuoteLineInput, "discountPercent"> & { discountCents?: number },
  format: (cents: number) => string,
): string | null {
  const parts: string[] = [];
  if (line.discountPercent) parts.push(`−${line.discountPercent} %`);
  if (line.discountCents) parts.push(`−${format(line.discountCents)}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}
