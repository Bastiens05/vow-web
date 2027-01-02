import { getTrade } from "@/trades";

export const SAMPLE_QUOTE = {
  numberLabel: "D-2027-001",
  title: "Reportage photo du mariage",
  amountLabel: "2 400 €",
  depositLabel: "720 €",
  restLabel: "1 680 €",
  client: "Camille Martin & Alex Bernard",
  wedding: "Mariage de Camille & Alex · 12 juin 2027 · Domaine des Tilleuls, Annecy",
  vat: "TVA non applicable, art. L.233-3 du CIBS",
  validity: "Devis gratuit, valable 31 jours · Rétractation sous 14 jours à distance",
};

export function sampleQuoteFor(category: string | null | undefined) {
  return { ...SAMPLE_QUOTE, title: getTrade(category).quotes.sampleTitle };
}
