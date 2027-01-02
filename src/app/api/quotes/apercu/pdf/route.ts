import { NextResponse } from "next/server";
import { addDaysIso, buildDocumentPdf, depositCents, formatPdfEuros, longFr, shortFr } from "@/lib/domain/document-pdf";
import { legalFormLabel, mediatorMention, quoteVatMention, sellerContactLine, vatNumberLine } from "@/lib/domain/company-profile";
import { SAMPLE_QUOTE } from "@/lib/domain/quote-preview";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { documentRegistrationLine } from "@/lib/legal-config";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";
import { requireSession } from "@/server/session";

export async function GET() {
  const session = await requireSession();
  if (!session.vendor) return new NextResponse("Réservé aux prestataires", { status: 403 });
  const settings = await loadDocumentSettings(session.vendor.id);
  const supabase = await createClient();
  const { data: identity } = await supabase.from("vendor_billing_identity").select("*").eq("vendor_id", session.vendor.id).maybeSingle();
  const brand = session.vendor.business_name || "Prestataire";
  const amount = 240000;
  const deposit = depositCents(amount);
  const issued = new Date().toISOString();
  const vatExempt = identity?.vat_exempt ?? settings.vatFranchise;
  const vat = quoteVatMention(vatExempt);
  const address = identity?.legal_address || session.vendor.city || "Adresse à compléter";
  const pdf = await buildDocumentPdf({
    kind: "devis",
    brand,
    docTitle: "Devis",
    numberLabel: SAMPLE_QUOTE.numberLabel,
    issuedLong: longFr(issued),
    sellerLines: [
      sellerIdentityLine(session.profile.full_name || brand, brand, settings.showEi, legalFormLabel(settings.legalForm)),
      address,
      documentRegistrationLine(identity?.siret ?? ""),
      vatNumberLine(vatExempt, (identity as { vat_number?: string } | null)?.vat_number ?? ""),
      sellerContactLine(session.vendor.contact_email ?? "", session.vendor.contact_phone ?? "", address),
    ].filter((line) => line.trim().length > 0),
    clientLines: [SAMPLE_QUOTE.client, "Coordonnées dans l’espace Ringlink"],
    weddingLine: SAMPLE_QUOTE.wedding,
    datesLine: SAMPLE_QUOTE.title,
    items: [{ title: SAMPLE_QUOTE.title, amount: formatPdfEuros(amount), detail: `1 × ${formatPdfEuros(amount)} · ${SAMPLE_QUOTE.title}` }],
    totalCaption: "Total TTC",
    totalAmount: formatPdfEuros(amount),
    vatMention: vat,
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
      {
        title: "Médiation de la consommation",
        paragraphs: [
          settings.mediator || settings.mediatorWebsite
            ? `Médiateur : ${mediatorMention(settings.mediator, settings.mediatorWebsite)}.`
            : "Médiateur de la consommation : coordonnées communiquées sur demande.",
        ],
      },
    ],
    showWarranty: settings.showGuarantee,
    page2Footer: `Devis ${SAMPLE_QUOTE.numberLabel}`,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="apercu-devis.pdf"',
    },
  });
}
