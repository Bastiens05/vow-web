import { NextResponse } from "next/server";
import {
  buildDocumentPdf,
  depositCents,
  formatPdfEuros,
  longFr,
  shortFr,
  type DocumentKind,
} from "@/lib/domain/document-pdf";
import { invoiceDueCents, invoiceSettled, paidDepositCents } from "@/lib/domain/finance";
import { coupleFullNames, formatLongDate, weddingTitle } from "@/lib/domain/format";
import { documentNumber } from "@/lib/domain/money";
import { legalFormLabel, mediatorMention, sellerContactLine, vatNumberLine } from "@/lib/domain/company-profile";
import { sellerIdentityLine } from "@/lib/domain/document-settings";
import { documentRegistrationLine } from "@/lib/legal-config";
import { createClient } from "@/lib/supabase/server";
import { loadDocumentSettings } from "@/server/document-settings";
import { loadInvoiceAssignments } from "@/server/copyright-assignment";
import { assignmentInvoiceLine } from "@/lib/domain/copyright-assignment";

function invoiceKind(title: string, amountCents: number): DocumentKind {
  if (amountCents < 0 || /avoir/i.test(title)) return "avoir";
  if (/acompte/i.test(title)) return "acompte";
  return "facture";
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: invoice } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!invoice) return new NextResponse("Introuvable", { status: 404 });
  const year = new Date(invoice.created_at).getFullYear();
  const [{ data: wedding }, { data: payments }, { data: vendor }, { data: identity }, { data: quote }] = await Promise.all([
    supabase
      .from("weddings")
      .select("partner_one_name, partner_one_last_name, partner_two_name, partner_two_last_name, wedding_date, venue_name, venue_city")
      .eq("id", invoice.wedding_id)
      .maybeSingle(),
    supabase.from("invoice_payments").select("kind, method, amount_cents, paid_on").eq("invoice_id", invoice.id).order("paid_on"),
    supabase.from("vendor_profiles").select("business_name, city, contact_email, contact_phone, user_id").eq("id", invoice.vendor_id).maybeSingle(),
    supabase.from("vendor_billing_identity").select("*").eq("vendor_id", invoice.vendor_id).maybeSingle(),
    invoice.quote_id
      ? supabase.from("quotes").select("number, created_at, amount_cents, title, deposit_kind, deposit_value, discount_kind, discount_value").eq("id", invoice.quote_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const { data: siblings } = invoice.quote_id
    ? await supabase.from("invoices").select("id, title, amount_cents, number, created_at, status").eq("quote_id", invoice.quote_id)
    : { data: [] };
  const acompteInvoice = (siblings ?? []).find((row) => row.id !== invoice.id && /acompte/i.test(row.title));
  const linkedFacture = (siblings ?? []).find((row) => row.id !== invoice.id && !/avoir|acompte/i.test(row.title));
  const names =
    invoice.client_name ||
    (wedding
      ? coupleFullNames(wedding.partner_one_name, wedding.partner_one_last_name, wedding.partner_two_name, wedding.partner_two_last_name) ||
        weddingTitle(wedding.partner_one_name, wedding.partner_two_name)
      : "Client");
  const brand = invoice.seller_name || vendor?.business_name || "Prestataire";
  const [{ data: profile }, settings] = await Promise.all([
    vendor?.user_id
      ? supabase.from("profiles").select("full_name").eq("id", vendor.user_id).maybeSingle()
      : Promise.resolve({ data: null }),
    loadDocumentSettings(invoice.vendor_id),
  ]);
  const legalName = (identity as { legal_name?: string } | null)?.legal_name || profile?.full_name || brand;
  const siret = invoice.seller_siret || identity?.siret || "";
  const { publicPostalAddress } = await import("@/server/legal-address");
  const address = publicPostalAddress(invoice.seller_address || identity?.legal_address || vendor?.city || "");
  const vatExempt = invoice.vat_exempt ?? identity?.vat_exempt ?? true;
  const vat = vatExempt ? "TVA non applicable, art. L.233-3 du CIBS" : "TVA 20 % incluse dans le total TTC.";
  const kind = invoiceKind(invoice.title, invoice.amount_cents);
  const numberLabel = documentNumber(kind === "avoir" ? "A" : "F", year, invoice.number);
  const signedAmount = kind === "avoir" ? -Math.abs(invoice.amount_cents) : invoice.amount_cents;
  const paid = (payments ?? []).reduce((sum, payment) => sum + payment.amount_cents, 0);
  const settled = invoice.status === "paid" || invoiceSettled(invoice.amount_cents, paid);
  const { loadQuoteLines, quoteDiscountFromRow } = await import("@/server/quote-cycle");
  const { depositCentsFromQuote, quoteTotals } = await import("@/lib/domain/quote-lines");
  const quoteLines = invoice.quote_id ? await loadQuoteLines(invoice.quote_id) : [];
  const quoteMoney = quoteLines.length && quote ? quoteTotals(quoteLines, quoteDiscountFromRow(quote)) : null;
  const orderTotal = quoteMoney?.totalCents ?? quote?.amount_cents ?? (kind === "acompte" ? invoice.amount_cents : Math.abs(invoice.amount_cents));
  const computedDeposit = quote
    ? depositCentsFromQuote({
        totalCents: orderTotal,
        depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
        depositValue: quote.deposit_value ?? 30,
      })
    : depositCents(orderTotal);
  const deposit = kind === "acompte" ? invoice.amount_cents : computedDeposit;
  const discountTotal = quoteMoney?.discountCents ?? 0;
  const weddingDate = wedding?.wedding_date ? formatLongDate(wedding.wedding_date) : "Date à fixer";
  const venue = [wedding?.venue_name, wedding?.venue_city].filter(Boolean).join(", ") || "Lieu à confirmer";
  const due = invoice.due_on ? shortFr(`${invoice.due_on}T00:00:00Z`) : shortFr(invoice.created_at);
  const quoteLabel = quote ? documentNumber("D", new Date(quote.created_at).getFullYear(), quote.number) : "";
  const docTitle = kind === "avoir" ? "Avoir" : kind === "acompte" ? "Facture d’acompte" : "Facture";
  const acomptePayment = (payments ?? []).find((payment) => payment.kind === "acompte");
  const { data: acomptePayments } = acompteInvoice
    ? await supabase.from("invoice_payments").select("amount_cents").eq("invoice_id", acompteInvoice.id)
    : { data: [] };
  const acompteDeduction = paidDepositCents({
    depositAmountCents: acompteInvoice?.amount_cents ?? 0,
    depositStatus: acompteInvoice?.status ?? "",
    depositPaymentsCents: (acomptePayments ?? []).reduce((sum, payment) => sum + payment.amount_cents, 0),
    recordedOnDocumentCents: acomptePayment?.amount_cents ?? 0,
  });

  const assignments = await loadInvoiceAssignments(invoice.id, invoice.quote_id);
  const assignmentItems = assignments.map((row) => ({
    title: "Cession de droits d'auteur",
    amount: row.price_mode === "included" ? "Incluse" : formatPdfEuros(row.amount_cents),
    detail: assignmentInvoiceLine(row.payload, weddingDate, quoteLabel || "devis signé"),
  }));
  const items =
    kind === "avoir"
      ? [
          {
            title: invoice.title,
            amount: formatPdfEuros(signedAmount),
            detail: `1 × ${formatPdfEuros(signedAmount)} · ${invoice.title}`,
          },
        ]
      : kind === "acompte"
        ? [
            {
              title: invoice.title,
              amount: formatPdfEuros(invoice.amount_cents),
              detail: `Acompte · ${quote?.title || invoice.title}`,
            },
            ...assignmentItems,
          ]
        : [
            {
              title: invoice.title,
              amount: formatPdfEuros(invoice.amount_cents),
              detail: `1 × ${formatPdfEuros(invoice.amount_cents)} · ${invoice.title}`,
            },
            ...assignmentItems,
          ];

  const paymentRows =
    kind === "avoir"
      ? [
          { label: "Nouveau total de la prestation", amount: formatPdfEuros(Math.max(0, orderTotal + signedAmount)) },
          ...(acompteDeduction > 0 ? [{ label: "Acompte déjà versé", amount: formatPdfEuros(-acompteDeduction) }] : []),
          { label: "Reste à payer", amount: formatPdfEuros(Math.max(0, orderTotal + signedAmount - acompteDeduction)) },
        ]
      : kind === "acompte"
        ? [
            { label: "Prix total de la commande TTC", amount: formatPdfEuros(orderTotal) },
            { label: "Acompte à payer à la signature", amount: formatPdfEuros(invoice.amount_cents) },
            { label: "Solde", amount: formatPdfEuros(orderTotal - invoice.amount_cents) },
          ]
        : [
            ...(acompteDeduction > 0 ? [{ label: "Acompte déjà versé", amount: formatPdfEuros(-acompteDeduction) }] : []),
            {
              label: "Reste à payer",
              amount: formatPdfEuros(
                invoiceDueCents({
                  invoiceAmountCents: invoice.amount_cents,
                  invoicePaidCents: paid,
                  acompteRecordedOnInvoice: Boolean(acomptePayment),
                  depositAmountCents: acompteInvoice?.amount_cents ?? 0,
                  depositStatus: acompteInvoice?.status ?? "",
                  depositPaymentsCents: (acomptePayments ?? []).reduce((sum, payment) => sum + payment.amount_cents, 0),
                  recordedOnDocumentCents: acomptePayment?.amount_cents ?? 0,
                }),
              ),
            },
          ];

  const pdf = await buildDocumentPdf({
    kind,
    brand,
    docTitle,
    numberLabel,
    issuedLong: longFr(invoice.created_at),
    sellerLines: [
      sellerIdentityLine(legalName, brand, settings.showEi, legalFormLabel(settings.legalForm)),
      address,
      documentRegistrationLine(siret),
      vatNumberLine(vatExempt, (identity as { vat_number?: string } | null)?.vat_number ?? ""),
      sellerContactLine(vendor?.contact_email ?? "", vendor?.contact_phone ?? "", address),
    ].filter((line) => line.trim().length > 0),
    clientLines: [names, "Coordonnées dans l’espace Ringlink"],
    weddingLine: `Mariage de ${wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : names} · ${weddingDate} · ${wedding?.venue_name || "Lieu à confirmer"}`,
    datesLine:
      kind === "avoir"
        ? `Émission ${shortFr(invoice.created_at)} · Prestation ${wedding?.wedding_date ? shortFr(`${wedding.wedding_date}T00:00:00Z`) : "—"} · ${invoice.title}`
        : `Émission ${shortFr(invoice.created_at)} · Prestation ${wedding?.wedding_date ? shortFr(`${wedding.wedding_date}T00:00:00Z`) : "—"} · Échéance ${due} · ${invoice.title}`,
    items,
    totalCaption: kind === "avoir" ? "Total TTC de l’avoir" : kind === "acompte" ? "Total TTC de l’acompte" : "Total TTC",
    totalAmount: formatPdfEuros(signedAmount),
    vatMention: vat,
    payments: paymentRows,
    footerLines:
      kind === "avoir"
        ? [
            `Avoir de ${formatPdfEuros(Math.abs(signedAmount))} · Aucun paiement demandé au titre de cet avoir · Escompte : néant.`,
            "Solde : virement ou carte · Retard : intérêt légal · Médiateur de la consommation.",
          ]
        : [
            `${invoice.payment_terms || identity?.payment_terms || "Virement ou carte bancaire"} · Escompte : néant · Retard : intérêt légal dès le lendemain de l’échéance.`,
            settings.mediator || settings.mediatorWebsite ? `Médiateur de la consommation : ${mediatorMention(settings.mediator, settings.mediatorWebsite)}.` : "Médiateur de la consommation : coordonnées communiquées sur demande.",
          ],
    legalSections: [
      { title: "Nature de l’opération", paragraphs: [`${invoice.title} : prestation de services${/album/i.test(invoice.title) ? " et fourniture d’un album" : ""}.`] },
      {
        title: kind === "avoir" ? "Règlement de l’avoir" : "Paiement",
        paragraphs: [
          kind === "avoir"
            ? `Avoir ${numberLabel} du ${shortFr(invoice.created_at)}, lié à la facture ${linkedFacture ? documentNumber("F", new Date(linkedFacture.created_at).getFullYear(), linkedFacture.number) : "d'origine"}. Motif : ${invoice.title}.`
            : `${docTitle} ${numberLabel} du ${shortFr(invoice.created_at)}${quoteLabel ? `, référence au devis ${quoteLabel}` : ""}. Échéance ${due}.`,
          `L’acompte, soit ${formatPdfEuros(deposit)}, est dû à la signature. Il engage les deux parties. Il est déduit du prix total, sans préjudice du droit de rétractation.`,
          "Coordonnées de règlement disponibles dans l’espace Ringlink du client. Référence de paiement : numéro du document. Escompte pour paiement anticipé : néant. Remise accordée : néant.",
          vat,
        ],
      },
      {
        title: "Pénalités de retard",
        paragraphs: [
          "À compter du lendemain de l’échéance, intérêts au taux d’intérêt légal en vigueur, de plein droit. Le client particulier n’est pas redevable de l’indemnité forfaitaire de recouvrement réservée aux professionnels.",
          `En cas de client professionnel : dès le lendemain de l’échéance et sans rappel, pénalités au taux de refinancement de la BCE majoré de 10 points, indemnité forfaitaire de ${formatPdfEuros(4000)} pour frais de recouvrement, et frais supplémentaires justifiés.`,
        ],
      },
      {
        title: "Prestation et livraison",
        paragraphs: [`Lieu de la prestation : ${venue}. Date : ${weddingDate}. Prix fermes, en euros. Déplacement inclus : ${formatPdfEuros(0)}. Remise : ${formatPdfEuros(discountTotal)}.`],
      },
      {
        title: "Droit à l’image et droits d’usage",
        paragraphs: [
          "Le droit à l'image concerne les personnes photographiées. Le prestataire ne publie les photographies dans son portfolio qu'avec l'accord du couple. Les droits d'usage sont ceux de la clause de cession du devis.",
          ...assignments.map((row) => row.clause_text),
        ],
      },
      { title: "Médiation de la consommation", paragraphs: [settings.mediator || settings.mediatorWebsite ? `Le client peut recourir au médiateur de la consommation : ${mediatorMention(settings.mediator, settings.mediatorWebsite)}.` : "Le client peut recourir à un médiateur de la consommation. Le prestataire communique ses coordonnées sur demande."] },
      {
        title: "Rétractation",
        paragraphs: [
          `En cas de conclusion à distance ou hors établissement, le couple dispose de 14 jours à compter de la conclusion du contrat pour se rétracter, sans motif.${quoteLabel ? ` Le formulaire a été remis avec le devis ${quoteLabel}.` : ""}`,
        ],
      },
    ],
    showWarranty: kind !== "avoir" && settings.showGuarantee,
    page2Footer: `${docTitle} ${numberLabel}`,
  });
  const filename = settled ? `facture-${invoice.number}-acquittee.pdf` : `facture-${invoice.number}.pdf`;
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
