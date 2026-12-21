import { renderBillingPdf } from "@/lib/domain/billing-pdf";

export async function GET() {
  const pdf = renderBillingPdf({
    kind: "quote",
    numberLabel: "D-2026-001",
    issuedOn: "21 décembre 2026",
    serviceOn: "2027-04-24",
    validUntil: "2027-01-20",
    seller: {
      legalName: "Camille Martin",
      siret: "12345678901234",
      address: "12 rue des Lilas, Lyon",
      vatExempt: true,
      vatNumber: "",
      vatOnDebit: false,
    },
    clientName: "Léa Martin & Hugo Bernard",
    servicePlace: "Château de la Louvière",
    vatRegime: "micro",
    lines: [
      { label: "Reportage photo", qty: 1, unit_ht_cents: 240_000 },
      { label: "Album 30x30", qty: 1, unit_ht_cents: 60_000 },
    ],
    depositCents: 75_000,
  });
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf" } });
}
