import { EditorialPdf } from "@/lib/domain/editorial-pdf";
import { formatLongDate } from "@/lib/domain/format";
import {
  billingTotals,
  frenchDueDate,
  lineHtCents,
  signedCents,
  type BillingKind,
  type BillingLine,
  type SellerSnapshot,
  type VatRegime,
} from "@/lib/domain/legal-billing";
import { formatEuros } from "@/lib/domain/money";

export type BillingPdfInput = {
  kind: "quote" | BillingKind;
  numberLabel: string;
  issuedOn: string;
  serviceOn?: string | null;
  dueOn?: string | null;
  validUntil?: string | null;
  seller: SellerSnapshot;
  clientName: string;
  clientAddress?: string | null;
  servicePlace?: string | null;
  vatRegime: VatRegime;
  lines: readonly BillingLine[];
  depositCents?: number;
  reference?: string | null;
};

function sellerLines(seller: SellerSnapshot) {
  const name = seller.legalName || "Prestataire";
  const company = /\b(EI|EURL|SARL|SAS|SA|SCI)\b|entrepreneur individuel/i.test(name);
  return [
    name,
    company ? null : seller.vatExempt ? "Entrepreneur individuel" : null,
    seller.address || null,
    seller.siret ? `SIRET ${seller.siret}` : "SIRET non renseigné",
    seller.vatExempt ? null : seller.vatNumber ? `TVA ${seller.vatNumber}` : null,
  ].filter((line): line is string => Boolean(line));
}

function writeWrapped(pdf: EditorialPdf, text: string, x: number, size: number, width = 78) {
  const words = text.split(/\s+/);
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width) {
      pdf.ensure(16);
      pdf.text(line, x, size);
      pdf.gap(14);
      line = word;
    } else line = next;
  }
  if (line) {
    pdf.ensure(16);
    pdf.text(line, x, size);
    pdf.gap(14);
  }
}

export function renderBillingPdf(input: BillingPdfInput) {
  const pdf = new EditorialPdf();
  const credit = input.kind === "credit_note";
  const quote = input.kind === "quote";
  const title = quote ? "Devis" : credit ? "Avoir" : "Facture";
  const totals = billingTotals({
    lines: input.lines,
    vatRegime: input.vatRegime,
    depositCents: input.depositCents ?? 0,
    kind: credit ? "credit_note" : "invoice",
  });
  const money = (cents: number) => formatEuros(credit ? signedCents("credit_note", cents) : cents);

  pdf.text("RINGLINK", 50, 11);
  pdf.gap(28);
  pdf.text(title, 50, 28, "serif");
  pdf.gap(18);
  pdf.text(input.numberLabel, 50, 12);
  pdf.gap(10);
  pdf.line(50, 545);
  pdf.gap(22);

  for (const line of sellerLines(input.seller)) {
    pdf.text(line, 50, 10);
    pdf.gap(13);
  }
  pdf.gap(8);
  pdf.text(`Client : ${input.clientName || "Couple"}`, 50, 11);
  pdf.gap(14);
  pdf.text(`Adresse du client : ${input.clientAddress?.trim() || "non renseignée"}`, 50, 10);
  pdf.gap(14);
  if (input.servicePlace) {
    pdf.text(`Lieu de la prestation : ${input.servicePlace}`, 50, 10);
    pdf.gap(14);
  }
  pdf.text(`Date d'émission : ${input.issuedOn}`, 50, 10);
  pdf.gap(14);
  if (input.serviceOn) {
    pdf.text(`Date de prestation : ${formatLongDate(input.serviceOn)}`, 50, 10);
    pdf.gap(14);
  }
  if (quote && input.validUntil) {
    pdf.text(`Durée de validité : jusqu'au ${formatLongDate(input.validUntil)}`, 50, 10);
    pdf.gap(14);
  }
  if (!quote && !credit) {
    pdf.text(`Échéance : ${frenchDueDate(input.dueOn) || "à préciser"}`, 50, 10);
    pdf.gap(14);
  }
  if (credit && input.reference) {
    pdf.text(`Annule la facture ${input.reference}`, 50, 10);
    pdf.gap(14);
  }
  if (!quote) {
    pdf.text("Nature de l'opération : Prestation de services", 50, 10);
    pdf.gap(14);
  }

  pdf.gap(8);
  pdf.line(50, 545);
  pdf.gap(18);
  pdf.text("Prestation", 50, 10);
  pdf.text("Qté", 340, 10);
  pdf.text("Montant", 470, 10);
  pdf.gap(8);
  pdf.line(50, 545);
  pdf.gap(16);
  for (const line of input.lines) {
    pdf.ensure(20);
    pdf.text(line.label, 50, 11);
    pdf.text(String(line.qty), 340, 11);
    pdf.text(money(lineHtCents(line)), 450, 11);
    pdf.gap(18);
  }

  pdf.gap(6);
  pdf.line(50, 545);
  pdf.gap(18);
  pdf.text(`Total HT : ${money(totals.ht)}`, 340, 11);
  pdf.gap(15);
  if (input.vatRegime === "standard") {
    pdf.text(`TVA 20 % : ${money(totals.vat)}`, 340, 11);
    pdf.gap(15);
  } else {
    writeWrapped(pdf, "TVA non applicable, art. 293 B du CGI", 50, 10, 70);
  }
  pdf.text(`Total TTC : ${money(totals.ttc)}`, 340, 12);
  pdf.gap(16);
  if (!quote && !credit) {
    pdf.text(`Acomptes déjà versés : ${formatEuros(totals.deposit)}`, 340, 11);
    pdf.gap(15);
    pdf.text(`Reste à payer : ${formatEuros(totals.due)}`, 340, 12);
    pdf.gap(18);
  }
  if (quote) {
    const deposit = Math.max(0, input.depositCents ?? 0);
    if (deposit > 0) {
      pdf.text(`Échéancier : acompte ${formatEuros(deposit)} à la signature`, 50, 10);
      pdf.gap(14);
      pdf.text(`Solde ${formatEuros(Math.max(0, totals.ttc - deposit))} avant la prestation`, 50, 10);
    } else {
      pdf.text("Échéancier : acompte à préciser sur le devis", 50, 10);
    }
    pdf.gap(20);
    pdf.line(50, 545);
    pdf.gap(18);
    pdf.text("Bon pour accord", 50, 14, "serif");
    pdf.gap(16);
    pdf.text("Date :", 50, 11);
    pdf.text("Signature :", 280, 11);
    pdf.gap(28);
    writeWrapped(pdf, "Conditions générales de vente : celles du prestataire, remises avec ce devis.", 50, 9, 88);
    writeWrapped(pdf, "Médiateur de la consommation : voir les CGV du prestataire.", 50, 9, 88);
  }
  if (!quote && !credit) {
    writeWrapped(pdf, "Pénalités de retard : trois fois le taux d'intérêt légal.", 50, 9, 88);
    writeWrapped(pdf, "Indemnité forfaitaire pour frais de recouvrement : 40 €.", 50, 9, 88);
  }
  return pdf.build(input.numberLabel);
}
