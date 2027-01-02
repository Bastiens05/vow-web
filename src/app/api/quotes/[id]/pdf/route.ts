import { NextResponse } from "next/server";
import {
  buildDocumentPdf,
  formatPdfEuros,
  longFr,
  shortFr,
} from "@/lib/domain/document-pdf";
import { depositCentsFromQuote, formatQuoteLineAmount, lineNetCents, quoteTotals } from "@/lib/domain/quote-lines";
import { copyrightAssignmentQuoteLine, quoteLegalMentions } from "@/lib/domain/quote-legal";
import { loadQuoteLines } from "@/server/quote-cycle";
import { coupleFullNames, formatLongDate, weddingTitle } from "@/lib/domain/format";
import { documentNumber } from "@/lib/domain/money";
import { legalFormLabel, mediatorMention, quoteVatMention, sellerContactLine, vatNumberLine } from "@/lib/domain/company-profile";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { documentRegistrationLine } from "@/lib/legal-config";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", id).maybeSingle();
  if (!quote) return new NextResponse("Introuvable", { status: 404 });
  const year = new Date(quote.created_at).getFullYear();
  const numberLabel = documentNumber("D", year, quote.number);
  const [{ data: wedding }, { data: vendor }, { data: identity }] = await Promise.all([
    supabase
      .from("weddings")
      .select("partner_one_name, partner_one_last_name, partner_two_name, partner_two_last_name, wedding_date, venue_name, venue_city")
      .eq("id", quote.wedding_id)
      .maybeSingle(),
    supabase
      .from("vendor_profiles")
      .select("business_name, city, contact_email, contact_phone, category, user_id")
      .eq("id", quote.vendor_id)
      .maybeSingle(),
    supabase.from("vendor_billing_identity").select("*").eq("vendor_id", quote.vendor_id).maybeSingle(),
  ]);
  const [{ data: profile }, settings] = await Promise.all([
    vendor?.user_id
      ? supabase.from("profiles").select("full_name").eq("id", vendor.user_id).maybeSingle()
      : Promise.resolve({ data: null }),
    loadDocumentSettings(quote.vendor_id),
  ]);
  const names = wedding
    ? coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name) ||
      weddingTitle(wedding.partner_one_name, wedding.partner_two_name)
    : "Couple";
  const brand = vendor?.business_name || "Prestataire";
  const legalName = (identity as { legal_name?: string } | null)?.legal_name || profile?.full_name || brand;
  const siret = identity?.siret || "";
  const { publicPostalAddress } = await import("@/server/legal-address");
  const address = publicPostalAddress(identity?.legal_address || vendor?.city || "");
  const lines = await loadQuoteLines(quote.id);
  const totals = lines.length
    ? quoteTotals(lines, { kind: quote.discount_kind === "amount" ? "amount" : "percent", value: quote.discount_value ?? 0 })
    : null;
  const amount = totals ? totals.totalCents : quote.amount_cents;
  const discountTotal = totals ? totals.discountCents : 0;
  const deposit = depositCentsFromQuote({
    totalCents: amount,
    depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
    depositValue: quote.deposit_value ?? settings.depositPercent,
  });
  const rest = amount - deposit;
  const validUntil = quote.valid_until ? shortFr(quote.valid_until) : shortFr(quote.created_at);
  const weddingDate = wedding?.wedding_date ? formatLongDate(wedding.wedding_date) : "Date à fixer";
  const venue = [wedding?.venue_name, wedding?.venue_city].filter(Boolean).join(", ") || "Lieu à confirmer";
  const vatExempt = quote.vat_exempt ?? identity?.vat_exempt !== false;
  const vat = quoteLegalMentions({
    validUntil,
    vatExempt,
    vatRate: quote.vat_rate ?? (vatExempt ? 0 : 20),
    vatMention: settings.vatMention,
    includeCopyright: false,
    weddingDate,
    quoteLabel: numberLabel,
  })[1] ?? quoteVatMention(vatExempt);
  const copyright = vendor?.category === "photographer" ? copyrightAssignmentQuoteLine({ weddingDate, quoteLabel: numberLabel }) : null;
  const items = [
    ...(lines.length
      ? lines.map((line) => ({
          title: line.title,
          amount: formatPdfEuros(lineNetCents(line)),
          detail: `${formatQuoteLineAmount(line, formatPdfEuros)}${line.discountPercent ? ` · remise ${line.discountPercent} %` : ""}${line.discountCents ? ` · remise ${formatPdfEuros(line.discountCents)}` : ""}${line.description ? ` · ${line.description}` : ""}${line.optional ? " · option" : ""}`,
        }))
      : [{ title: quote.title, amount: formatPdfEuros(amount), detail: `1 × ${formatPdfEuros(amount)} · ${quote.title}` }]),
    ...(copyright ? [{ title: copyright.title, amount: "Incluse", detail: copyright.detail }] : []),
  ];
  const pdf = await buildDocumentPdf({
    kind: "devis",
    brand,
    docTitle: "Devis",
    numberLabel,
    issuedLong: longFr(quote.created_at),
    sellerLines: [
      sellerIdentityLine(legalName, brand, settings.showEi, legalFormLabel(settings.legalForm)),
      address,
      documentRegistrationLine(siret),
      vatNumberLine(identity?.vat_exempt !== false, (identity as { vat_number?: string } | null)?.vat_number ?? ""),
      sellerContactLine(vendor?.contact_email ?? "", vendor?.contact_phone ?? "", address),
    ].filter((line) => line.trim().length > 0),
    clientLines: [names, "Coordonnées dans l’espace Ringlink"],
    weddingLine: `Mariage de ${wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : names} · ${weddingDate} · ${wedding?.venue_name || "Lieu à confirmer"}`,
    datesLine: `Lieu : ${venue} · ${quote.title}`,
    items,
    totalCaption: "Total TTC",
    totalAmount: formatPdfEuros(amount),
    vatMention: vat,
    payments: [
      { label: quote.deposit_kind === "amount" ? "Acompte à la signature" : `Acompte de ${quote.deposit_value ?? 30} % à la signature`, amount: formatPdfEuros(deposit) },
      { label: "Solde à J-30", amount: formatPdfEuros(rest) },
    ],
    footerLines: [
      `Devis gratuit, valable jusqu’au ${validUntil} · Rétractation sous 14 jours à distance`,
      `Bon pour accord — signature électronique · Date : … / … / ……`,
    ],
    legalSections: [
      {
        title: "Prestation et livraison",
        paragraphs: [
          `Prestation : ${quote.title}. Lieu : ${venue}. Date du mariage : ${weddingDate}. Prix fermes, en euros. Déplacement inclus : ${formatPdfEuros(0)}. Remise : ${formatPdfEuros(discountTotal)}.`,
        ],
      },
      {
        title: "Paiement",
        paragraphs: [
          `L’acompte, soit ${formatPdfEuros(deposit)}, est dû à la signature. Il ne s’agit pas d’arrhes : les deux parties s’engagent définitivement. Il est déduit du prix total, sans préjudice du droit de rétractation.`,
          `Solde de ${formatPdfEuros(rest)}. Paiement par carte bancaire ou virement. En cas de retard, intérêts au taux d’intérêt légal en vigueur à compter du lendemain de l’échéance. Escompte pour paiement anticipé : néant.`,
          vat,
        ],
      },
      {
        title: "Annulation et report",
        paragraphs: [
          "Annulation écrite du couple : jusqu’à 90 jours avant le mariage, retenue de 10 % du prix total ; de 89 à 30 jours, retenue de 30 % ; à moins de 30 jours, retenue de 50 %. Le surplus versé est remboursé. Un report gratuit sous 12 mois, si le prestataire est disponible. Si le prestataire annule : remplacement accepté par le couple ou remboursement intégral.",
        ],
      },
      {
        title: "Cession de droits d'auteur",
        paragraphs: copyright ? [copyright.detail] : ["Le prestataire reste auteur des photographies. Après paiement intégral, il cède au couple, à titre non exclusif, les droits de reproduire et représenter les photos livrées pour un usage privé et non commercial."],
      },
      {
        title: "Droit à l’image et droits d’usage",
        paragraphs: [
          "Le prestataire reste auteur des photographies. Après paiement intégral, il cède au couple, à titre non exclusif, les droits de reproduire et représenter les photos livrées pour un usage privé et non commercial, dans le monde entier, sur tous supports, pendant 50 ans. Toute diffusion publique ou commerciale nécessite un accord écrit distinct.",
        ],
      },
      {
        title: "Force majeure",
        paragraphs: [
          "En cas de force majeure (article 1218 du Code civil), la partie empêchée informe l’autre sans délai et un report est convenu. Si l’empêchement est définitif, le contrat est résolu et les sommes correspondant aux prestations non réalisées sont remboursées, sans pénalité.",
        ],
      },
      {
        title: "Médiation de la consommation",
        paragraphs: [settings.mediator || settings.mediatorWebsite ? `En cas de litige non résolu après une réclamation écrite auprès de nous, vous pouvez recourir gratuitement à la médiation de la consommation : ${mediatorMention(settings.mediator, settings.mediatorWebsite)}.` : "Le client peut recourir à un médiateur de la consommation. Le prestataire communique ses coordonnées sur demande."],
      },
      {
        title: "Droit de rétractation",
        paragraphs: [
          "En cas de signature à distance ou hors établissement, vous disposez de 14 jours à compter de la conclusion du contrat pour vous rétracter, sans motif (article L221-18 du Code de la consommation). Ce droit s’applique à toute la commande. Notifiez votre décision par le formulaire ci-dessous ou tout autre écrit dénué d’ambiguïté avant l’expiration du délai. Vous pouvez aussi vous rétracter en ligne dans Ringlink.",
          "Remboursement intégral sans retard, au plus tard 14 jours après notification, avec le même moyen de paiement sauf accord contraire. Aucune exécution anticipée n’est demandée. La rétractation prime sur les conditions d’annulation.",
        ],
      },
      {
        title: "Formulaire de rétractation",
        paragraphs: [
          "À compléter et renvoyer uniquement si vous souhaitez vous rétracter du contrat.",
          `À l’attention de : ${brand} — ${legalName}, ${address || "adresse à compléter"}${vendor?.contact_email ? ` · ${vendor.contact_email}` : ""}.`,
          `Je vous notifie / Nous vous notifions (*) par la présente ma / notre (*) rétractation du contrat portant sur la vente du bien / la prestation de service (*) ci-dessous : ${quote.title} — devis ${numberLabel}.`,
          "Commandé le / reçu le (*) : …………… Nom du / des consommateur(s) : …………… Adresse du / des consommateur(s) : ………………………………………… Date : …………… Signature du / des consommateur(s), uniquement sur papier : …………… (*) Rayez la mention inutile.",
          `Pour ${brand} : devis établi le ${shortFr(quote.created_at)}. En signant, le client reconnaît avoir reçu les CGV et le formulaire de rétractation.`,
        ],
      },
    ],
    showWarranty: settings.showGuarantee,
    page2Footer: `Devis ${numberLabel}`,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="devis-${quote.number}.pdf"`,
    },
  });
}
