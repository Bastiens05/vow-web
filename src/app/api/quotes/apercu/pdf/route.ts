import { NextResponse } from "next/server";
import { addDaysIso, buildDocumentPdf, depositCents, formatPdfEuros, longFr, shortFr, VAT_CIBS } from "@/lib/domain/document-pdf";
import { sampleQuoteFor } from "@/lib/domain/quote-preview";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { loadDocumentSettings } from "@/server/document-settings";
import { requireSession } from "@/server/session";

export async function GET() {
  const session = await requireSession();
  if (!session.vendor) return new NextResponse("Réservé aux prestataires", { status: 403 });
  const settings = await loadDocumentSettings(session.vendor.id);
  const sample = sampleQuoteFor(session.vendor.category);
  const brand = session.vendor.business_name || "Prestataire";
  const amount = 240000;
  const deposit = depositCents(amount);
  const issued = new Date().toISOString();
  const pdf = await buildDocumentPdf({
    kind: "devis",
    brand,
    docTitle: "Devis",
    numberLabel: sample.numberLabel,
    issuedLong: longFr(issued),
    sellerLines: [
      sellerIdentityLine(session.profile.full_name || brand, brand, settings.showEi),
      session.vendor.city || "Adresse à compléter",
      [session.vendor.contact_email, session.vendor.contact_phone].filter(Boolean).join(" · ") || "Coordonnées à compléter",
    ],
    clientLines: [sample.client, "Coordonnées dans l’espace Ringlink"],
    weddingLine: sample.wedding,
    datesLine: sample.title,
    items: [{ title: sample.title, amount: formatPdfEuros(amount), detail: `1 × ${formatPdfEuros(amount)} · ${sample.title}` }],
    totalCaption: "Total TTC",
    totalAmount: formatPdfEuros(amount),
    vatMention: VAT_CIBS,
    payments: [
      { label: `Acompte de ${settings.depositPercent} % à la signature`, amount: formatPdfEuros(deposit) },
      { label: "Reste à payer", amount: formatPdfEuros(amount - deposit) },
    ],
    footerLines: [`Devis gratuit, valable jusqu’au ${shortFr(addDaysIso(issued, 31))} · Rétractation sous 14 jours à distance`],
    legalSections: [
      {
        title: "Présentation",
        paragraphs: ["Ceci est un aperçu avec des données d’exemple. Il reprend vos réglages de documents Ringlink."],
      },
    ],
    showWarranty: settings.showGuarantee,
    page2Footer: `Devis ${sample.numberLabel}`,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="apercu-devis.pdf"',
    },
  });
}
