import { coupleFullNames, weddingTitle } from "@/lib/domain/format";
import { documentNumber } from "@/lib/domain/money";

export function dossierSearchHaystack(input: {
  partnerOne: string;
  partnerTwo: string;
  partnerOneLast?: string | null;
  partnerTwoLast?: string | null;
  invoices: readonly { title: string; number: number; createdAt: string; amountCents: number }[];
}): string {
  const names = [
    weddingTitle(input.partnerOne, input.partnerTwo),
    coupleFullNames(input.partnerOne, input.partnerOneLast, input.partnerTwo, input.partnerTwoLast),
    input.partnerOne,
    input.partnerTwo,
    input.partnerOneLast ?? "",
    input.partnerTwoLast ?? "",
  ];
  const invoices = input.invoices.flatMap((invoice) => {
    const year = new Date(invoice.createdAt).getFullYear();
    const kind = invoice.amountCents < 0 || /avoir/i.test(invoice.title) ? "A" : "F";
    return [invoice.title, String(invoice.number), documentNumber(kind, year, invoice.number)];
  });
  return `${names.join(" ")} ${invoices.join(" ")}`.toLowerCase();
}

export function dossierMatchesQuery(
  haystack: string,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return haystack.includes(needle);
}
