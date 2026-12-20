import { formatLongDate } from "@/lib/domain/format";
import { formatEuros } from "@/lib/domain/money";

export const VAT_RATE = 0.2;
export const OPERATION_NATURES = ["Prestation de services", "Livraison de biens", "Mixte"] as const;
export type OperationNature = (typeof OPERATION_NATURES)[number];
export type VatRegime = "micro" | "standard";
export type BillingKind = "invoice" | "credit_note";
export type BillingStatus = "draft" | "issued";

export type BillingLine = {
  label: string;
  qty: number;
  unit_ht_cents: number;
};

export type SellerSnapshot = {
  legalName: string;
  siret: string;
  address: string;
  vatExempt: boolean;
  vatNumber: string;
  vatOnDebit: boolean;
};

export function isOperationNature(value: string): value is OperationNature {
  return (OPERATION_NATURES as readonly string[]).includes(value);
}

export function sirenDigits(value: string) {
  return value.replace(/\s/g, "");
}

export function sirenError(value: string) {
  const digits = sirenDigits(value);
  if (!digits) return null;
  if (!/^\d{9}$/.test(digits)) return "Le SIREN doit comporter exactement 9 chiffres.";
  return null;
}

export function regimeLabel(regime: VatRegime) {
  return regime === "micro" ? "Micro-entreprise (TVA non applicable)" : "Assujetti à la TVA";
}

export function documentStatusLabel(kind: BillingKind, status: BillingStatus) {
  if (status === "draft") return "Brouillon";
  return kind === "credit_note" ? "Émis" : "Émise";
}

export function lineHtCents(line: BillingLine) {
  return Math.round(line.qty * line.unit_ht_cents);
}

export function billingTotals(input: {
  lines: readonly BillingLine[];
  vatRegime: VatRegime;
  depositCents: number;
  kind: BillingKind;
}) {
  const ht = input.lines.reduce((sum, line) => sum + lineHtCents(line), 0);
  const vat = input.vatRegime === "standard" ? Math.round(ht * VAT_RATE) : 0;
  const ttc = ht + vat;
  const deposit = input.kind === "credit_note" ? 0 : Math.max(0, input.depositCents);
  const due = input.kind === "credit_note" ? 0 : Math.max(0, ttc - deposit);
  return { ht, vat, ttc, deposit, due };
}

export function signedCents(kind: BillingKind, cents: number) {
  return kind === "credit_note" ? -Math.abs(cents) : cents;
}

export function defaultDueOn(from = new Date()) {
  const due = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 30));
  return due.toISOString().slice(0, 10);
}

export function frenchDueDate(iso: string | null | undefined) {
  if (!iso) return "";
  return formatLongDate(iso);
}

export function legalDocumentLines(input: {
  kind: BillingKind;
  status: BillingStatus;
  numberLabel: string | null;
  issuedOn: string;
  dueOn: string | null;
  seller: SellerSnapshot;
  clientName: string;
  clientSiren: string;
  nature: string;
  vatRegime: VatRegime;
  vatOnDebit: boolean;
  lines: readonly BillingLine[];
  depositCents: number;
  reference?: string | null;
}): string[] {
  const credit = input.kind === "credit_note";
  const totals = billingTotals({
    lines: input.lines,
    vatRegime: input.vatRegime,
    depositCents: input.depositCents,
    kind: input.kind,
  });
  const heading = credit ? "Avoir" : "Facture";
  const number = input.numberLabel ?? "Brouillon";
  const money = (cents: number) => formatEuros(signedCents(input.kind, cents));
  const rows = [
    "RINGLINK",
    `${heading} ${number}`,
    `Date : ${input.issuedOn}`,
    credit ? null : `Échéance : ${frenchDueDate(input.dueOn) || "à préciser"}`,
    input.reference ? `En référence à la facture ${input.reference}` : null,
    `Régime : ${regimeLabel(input.vatRegime)}`,
    documentStatusLabel(input.kind, input.status),
    `Émetteur : ${input.seller.legalName || "-"}`,
    `SIRET : ${input.seller.siret || "-"}`,
    `Adresse : ${input.seller.address || "-"}`,
    input.vatRegime === "standard" && input.seller.vatNumber ? `N° TVA : ${input.seller.vatNumber}` : null,
    `Client : ${input.clientName || "-"}`,
    `SIREN client : ${input.clientSiren.trim() || "non renseigné (particuliers)"}`,
    `Nature de l'opération : ${input.nature}`,
    ...input.lines.map((line) => `${line.label} · ${line.qty} × ${money(line.unit_ht_cents)} · ${money(lineHtCents(line))}`),
    `${credit ? "Total HT à déduire" : "Total HT"} : ${money(totals.ht)}`,
    input.vatRegime === "standard"
      ? `${credit ? "TVA 20 % à déduire" : "TVA 20 %"} : ${money(totals.vat)}`
      : "TVA non applicable, art. 293 B du CGI.",
    `${credit ? "Total TTC à déduire" : "Total TTC"} : ${money(totals.ttc)}`,
    credit ? null : `Acompte déjà versé : ${formatEuros(totals.deposit)}`,
    credit ? null : `Reste à payer : ${formatEuros(totals.due)}`,
    input.vatRegime === "standard" && input.vatOnDebit ? "Option pour le paiement de la TVA d'après les débits." : null,
    credit ? null : "Pénalités de retard : trois fois le taux d'intérêt légal.",
    credit ? null : "Indemnité forfaitaire pour frais de recouvrement : 40 €.",
  ];
  return rows.filter((line): line is string => Boolean(line));
}
