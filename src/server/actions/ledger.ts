"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  invoiceSettled,
  isPaymentKind,
  isPaymentMethod,
  remainingCents,
} from "@/lib/domain/finance";
import { frenchDateToIso } from "@/lib/domain/french-date";
import { eurosToCents, formatEuros } from "@/lib/domain/money";
import { siteUrl } from "@/lib/env";
import { isReviewFlagReason } from "@/lib/domain/reviews";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { createDepositCheckout, stripeEnabled } from "@/server/stripe";
import type { ActionState } from "@/server/actions/auth";
import { sendCoupleMail } from "@/server/product-mail";
import { requireSession } from "@/server/session";
import { quoteAcceptedForBilling, quoteCanBeSent } from "@/lib/domain/quotes";

async function nextNumber(table: "quotes" | "invoices", vendorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from(table).select("number").eq("vendor_id", vendorId).order("number", { ascending: false }).limit(1);
  return (data?.[0]?.number ?? 0) + 1;
}

function relationMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

export async function createQuote(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const title = String(formData.get("title") ?? "").trim();
  const cents = eurosToCents(String(formData.get("amount") ?? ""));
  if (title.length < 2) return { error: "Donnez un titre au devis." };
  if (cents === null) return { error: "Indiquez un montant en euros." };
  const supabase = await createClient();
  let amount = cents;
  let assignment = null as import("@/lib/domain/copyright-assignment").CopyrightAssignment | null;
  if (formData.get("assignment_add") === "on" && session.vendor.category === "photographer") {
    const { assignmentFromForm, defaultAssignment, validateAssignment, assignmentBillableTtcCents } = await import("@/lib/domain/copyright-assignment");
    const { loadDocumentSettings } = await import("@/server/document-settings");
    const settings = await loadDocumentSettings(session.vendor.id);
    const { data: wedding } = await supabase
      .from("weddings")
      .select("partner_one_name, partner_two_name, wedding_date")
      .eq("id", weddingId)
      .maybeSingle();
    assignment = assignmentFromForm(
      formData,
      defaultAssignment({
        authorName: session.profile.full_name || session.vendor.business_name,
        companyName: session.vendor.business_name,
        beneficiary: wedding ? `${wedding.partner_one_name} & ${wedding.partner_two_name}` : "Couple",
        vatExempt: settings.vatFranchise,
      }),
    );
    const invalid = validateAssignment(assignment);
    if (invalid) return { error: invalid };
    amount += assignmentBillableTtcCents(assignment);
  }
  const { data: created, error } = await supabase
    .from("quotes")
    .insert({
      wedding_id: weddingId,
      vendor_id: session.vendor.id,
      number: await nextNumber("quotes", session.vendor.id),
      title,
      amount_cents: amount,
    })
    .select("id")
    .maybeSingle();
  if (error || !created) return { error: messageFromError(error) };
  if (assignment) {
    const { saveQuoteAssignment } = await import("@/server/copyright-assignment");
    const { data: wedding } = await supabase.from("weddings").select("partner_one_name, partner_two_name, wedding_date").eq("id", weddingId).maybeSingle();
    await saveQuoteAssignment({
      vendorId: session.vendor.id,
      weddingId,
      quoteId: created.id,
      assignment,
      weddingLabel: wedding ? `leur mariage de ${wedding.partner_one_name} & ${wedding.partner_two_name}` : "ce mariage",
    });
  }
  {
    const { ensureLegacyLine } = await import("@/server/quote-cycle");
    await ensureLegacyLine(created.id, title, amount);
  }
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath("/dossiers");
  return { success: "Devis créé." };
}

function revalidateQuotePaths(weddingId: string) {
  revalidatePath("/dossiers");
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath(`/mariage/${weddingId}/documents`);
  revalidatePath(`/mariage/${weddingId}/messages`);
  revalidatePath(`/mariage/${weddingId}`);
  revalidatePath("/espace");
  revalidatePath("/messages");
}

export async function setQuoteStatus(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "sent" || !id || !weddingId) return;
  const { vendorWriteBlockedMessage } = await import("@/server/vendor-write");
  const blocked = await vendorWriteBlockedMessage();
  if (blocked) redirect(`/dossiers?mariage=${weddingId}&envoi=bloque`);
  const supabase = await createClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("id, title, amount_cents, status, vendor_id, wedding_id, number")
    .eq("id", id)
    .maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id || quote.wedding_id !== weddingId) {
    redirect(`/dossiers?mariage=${weddingId}&envoi=erreur`);
  }
  if (!quoteCanBeSent(quote.status)) {
    redirect(`/dossiers?mariage=${weddingId}&envoi=erreur`);
  }
  const { loadQuoteAssignments } = await import("@/server/copyright-assignment");
  const { validateAssignment } = await import("@/lib/domain/copyright-assignment");
  const assignments = await loadQuoteAssignments(id);
  for (const row of assignments) {
    const invalid = validateAssignment(row.payload);
    if (invalid) redirect(`/dossiers?mariage=${weddingId}&envoi=erreur`);
  }
  const [{ data: coupleMembers }, { data: pendingInvites }] = await Promise.all([
    supabase.from("wedding_members").select("user_id").eq("wedding_id", weddingId).eq("member_role", "couple").limit(1),
    supabase.from("invitations").select("id").eq("wedding_id", weddingId).eq("invited_role", "couple").is("accepted_at", null).limit(1),
  ]);
  if ((coupleMembers ?? []).length === 0 && (pendingInvites ?? []).length === 0) {
    redirect(`/dossiers?mariage=${weddingId}&devis=couple-manquant`);
  }
  const updated = await supabase.from("quotes").update({ status: "sent" }).eq("id", id).eq("status", "draft").select("id").maybeSingle();
  if (updated.error || !updated.data) {
    redirect(`/dossiers?mariage=${weddingId}&envoi=erreur`);
  }
  const { serviceClient } = await import("@/server/service");
  const { notificationEmails } = await import("@/lib/domain/notification-emails");
  const { documentNumber } = await import("@/lib/domain/money");
  const { data: weddingNames } = await supabase
    .from("weddings")
    .select("partner_one_name, partner_two_name")
    .eq("id", weddingId)
    .maybeSingle();
  const { coupleGreetingName } = await import("@/lib/domain/auth-confirm");
  const mail = notificationEmails.quoteSent({
    firstName: coupleGreetingName(weddingNames?.partner_one_name, weddingNames?.partner_two_name),
    vendor: session.vendor.business_name || "Votre prestataire",
    number: documentNumber("D", new Date().getFullYear(), quote.number ?? 0),
  });
  // Un seul e-mail : outbox + notification_deliveries dès que la clé service est là.
  if (!serviceClient()) {
    const euros = (quote.amount_cents / 100).toLocaleString("fr-FR");
    await sendCoupleMail(supabase, weddingId, {
      subject: `Devis · ${quote.title}`,
      heading: "Votre devis",
      body: `${quote.title}, ${euros} €. Il vous attend dans Documents, où vous pouvez l'accepter.`,
      buttonLabel: "Voir le devis",
      path: `/mariage/${weddingId}/documents`,
    });
  }
  await supabase.rpc("notify_couple_quote", { p_wedding_id: weddingId, p_quote_id: id });
  const { notifyCoupleEvent } = await import("@/server/couple-notify");
  await notifyCoupleEvent({
    supabase,
    weddingId,
    authorId: session.userId,
    eventType: "quote_sent",
    eventKey: `${id}:sent`,
    mail,
    memberHref: `/mariage/${weddingId}/documents`,
    vendorUserId: session.userId,
  });
  revalidateQuotePaths(weddingId);
}

export async function remindQuote(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  if (!id || !weddingId) return;
  const supabase = await createClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("id, title, amount_cents, status, wedding_id, vendor_id")
    .eq("id", id)
    .maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id || quote.wedding_id !== weddingId || quote.status !== "sent") return;
  const euros = (quote.amount_cents / 100).toLocaleString("fr-FR");
  await sendCoupleMail(supabase, weddingId, {
    subject: `Rappel · devis ${quote.title}`,
    heading: "Votre devis attend votre signature",
    body: `${quote.title}, ${euros} €. Il attend toujours votre signature.`,
    buttonLabel: "Voir le devis",
    path: `/mariage/${weddingId}/devis`,
  });
  revalidatePath(`/dossiers`);
}

export async function respondToQuote(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const accept = formData.get("accept") === "yes";
  const reason = String(formData.get("reason") ?? "");
  if (!id || !weddingId) return;
  const supabase = await createClient();
  const { data: couple } = await supabase.rpc("is_wedding_couple", { wid: weddingId });
  if (!couple) return;
  if (accept) {
    const { loadQuoteAssignments, acceptQuoteAssignments } = await import("@/server/copyright-assignment");
    const assignments = await loadQuoteAssignments(id);
    if (assignments.length > 0 && formData.get("assignment_accept") !== "on") return;
    if (assignments.length > 0) {
      const session = await requireSession();
      await acceptQuoteAssignments(id, session.userId);
    }
  }
  const selected = formData.getAll("option_id").map(String).filter(Boolean);
  const withOptions = await supabase.rpc("respond_to_quote_with_options", {
    p_id: id,
    p_accept: accept,
    p_reason: reason,
    p_selected: selected,
  });
  if (withOptions.error) {
    await supabase.rpc("respond_to_quote", { p_id: id, p_accept: accept, p_reason: reason });
  }
  if (accept) {
    const { generateContractDraft } = await import("@/server/quote-cycle");
    await generateContractDraft(id);
  }
  const { data: quote } = await supabase.from("quotes").select("vendor_id, number, wedding_id").eq("id", id).maybeSingle();
  if (quote) {
    const { data: vendor } = await supabase.from("vendor_profiles").select("user_id, business_name").eq("id", quote.vendor_id).maybeSingle();
    const { data: wedding } = await supabase.from("weddings").select("partner_one_name, partner_two_name").eq("id", weddingId).maybeSingle();
    if (vendor) {
      const { notifyUser } = await import("@/server/notify");
      const { notificationEmails } = await import("@/lib/domain/notification-emails");
      const { documentNumber } = await import("@/lib/domain/money");
      const couple = `${wedding?.partner_one_name ?? ""} & ${wedding?.partner_two_name ?? ""}`.trim();
      const mail = accept
        ? notificationEmails.quoteAccepted({
            firstName: "Bonjour",
            couple,
            number: documentNumber("D", new Date().getFullYear(), quote.number ?? 0),
            date: new Date().toLocaleDateString("fr-FR"),
          })
        : notificationEmails.quoteRefused({
            firstName: "Bonjour",
            couple,
            number: documentNumber("D", new Date().getFullYear(), quote.number ?? 0),
          });
      await notifyUser({
        userId: vendor.user_id,
        weddingId,
        eventType: accept ? "quote_accepted" : "quote_refused",
        eventKey: `${id}:${accept ? "accepted" : "refused"}`,
        body: mail.heading,
        href: `/dossiers?mariage=${weddingId}&devis=${id}&fiche=1`,
        email: { to: "", ...mail },
      });
    }
  }
  revalidateQuotePaths(weddingId);
}

export async function setAgreedPrice(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const cents = eurosToCents(String(formData.get("amount") ?? ""));
  if (cents === null || cents <= 0) return { error: "Indiquez le prix convenu en euros." };
  const supabase = await createClient();
  const { data: open } = await supabase
    .from("quotes")
    .select("id")
    .eq("wedding_id", weddingId)
    .eq("vendor_id", session.vendor.id)
    .neq("status", "invoiced")
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (open) {
    const { error } = await supabase.from("quotes").update({ amount_cents: cents }).eq("id", open.id);
    if (error) return { error: messageFromError(error) };
  } else {
    const { error } = await supabase.from("quotes").insert({
      wedding_id: weddingId,
      vendor_id: session.vendor.id,
      number: await nextNumber("quotes", session.vendor.id),
      title: "Prix convenu",
      amount_cents: cents,
    });
    if (error) return { error: messageFromError(error) };
  }
  revalidatePath(`/mariage/${weddingId}/devis`);
  return { success: "Prix convenu enregistré." };
}

export async function invoiceQuote(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const quoteId = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id || quote.status === "invoiced") return;
  if (!quoteAcceptedForBilling(quote.status)) return;
  const issued = await supabase.rpc("issue_invoice_from_quote", { p_quote: quoteId });
  if (issued.error && !relationMissing(issued.error)) {
    redirect(`/mariage/${weddingId}/devis?facture=erreur`);
  }
  if (issued.error) {
    const due = new Date();
    due.setUTCDate(due.getUTCDate() + 14);
    const { error } = await supabase.from("invoices").insert({
      wedding_id: quote.wedding_id,
      vendor_id: quote.vendor_id,
      quote_id: quote.id,
      number: await nextNumber("invoices", session.vendor.id),
      title: quote.title,
      amount_cents: quote.amount_cents,
      due_on: due.toISOString().slice(0, 10),
    });
    if (error) redirect(`/mariage/${weddingId}/devis?facture=erreur`);
    await supabase.from("quotes").update({ status: "invoiced" }).eq("id", quote.id);
  }
  const { data: issuedInvoice } = await supabase.from("invoices").select("id").eq("quote_id", quote.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (issuedInvoice) {
    const { freezeAssignmentsOnInvoice } = await import("@/server/copyright-assignment");
    await freezeAssignmentsOnInvoice(quote.id, issuedInvoice.id);
  }
  const euros = (quote.amount_cents / 100).toLocaleString("fr-FR");
  await sendCoupleMail(supabase, weddingId, {
    subject: `Facture · ${quote.title}`,
    heading: "Votre facture",
    body: `${quote.title}, ${euros} €. L'échéance est dans 14 jours.`,
    buttonLabel: "Voir la facture",
    path: `/mariage/${weddingId}/documents`,
  });
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath(`/mariage/${weddingId}/documents`);
  revalidatePath("/dossiers");
  revalidatePath("/espace");
  revalidatePath("/tresorerie");
}

export async function issueQuoteDocument(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const quoteId = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id) return;
  if (!quoteAcceptedForBilling(quote.status)) return;
  if (kind === "facture") {
    const due = new Date();
    due.setUTCDate(due.getUTCDate() + 14);
    const { error } = await supabase.from("invoices").insert({
      wedding_id: quote.wedding_id,
      vendor_id: quote.vendor_id,
      quote_id: quote.id,
      number: await nextNumber("invoices", session.vendor.id),
      title: quote.title,
      amount_cents: quote.amount_cents,
      due_on: due.toISOString().slice(0, 10),
    });
    if (error) redirect(`/dossiers?mariage=${weddingId}`);
    await supabase.from("quotes").update({ status: "invoiced" }).eq("id", quote.id);
    revalidatePath("/dossiers");
    revalidatePath("/tresorerie");
    return;
  }
  const { depositCentsFromQuote, quoteTotals } = await import("@/lib/domain/quote-lines");
  const { loadQuoteLines, quoteDiscountFromRow } = await import("@/server/quote-cycle");
  const quoteLines = await loadQuoteLines(quote.id);
  const totalCents = quoteLines.length ? quoteTotals(quoteLines, quoteDiscountFromRow(quote)).totalCents : quote.amount_cents;
  const deposit = depositCentsFromQuote({
    totalCents,
    depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
    depositValue: quote.deposit_value ?? 30,
  });
  const amount = kind === "avoir" ? quote.amount_cents : deposit;
  const title = kind === "avoir" ? `Avoir · ${quote.title}` : `Acompte · ${quote.title}`;
  const due = new Date();
  due.setUTCDate(due.getUTCDate() + 14);
  const { error } = await supabase.from("invoices").insert({
    wedding_id: quote.wedding_id,
    vendor_id: quote.vendor_id,
    quote_id: quote.id,
    number: await nextNumber("invoices", session.vendor.id),
    title,
    amount_cents: amount,
    due_on: due.toISOString().slice(0, 10),
  });
  if (error) redirect(`/dossiers?mariage=${weddingId}`);
  revalidatePath("/dossiers");
  revalidatePath("/tresorerie");
}

export async function markInvoicePaid(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: invoice } = await supabase.from("invoices").select("vendor_id, wedding_id, amount_cents").eq("id", id).maybeSingle();
  if (!invoice || invoice.vendor_id !== session.vendor.id) return;
  const { data: rows, error: paymentsError } = await supabase.from("invoice_payments").select("amount_cents").eq("invoice_id", id);
  const paid = (rows ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const rest = remainingCents(invoice.amount_cents, paid);
  if (rest > 0 && !relationMissing(paymentsError)) {
    const { error } = await supabase.from("invoice_payments").insert({
      invoice_id: id,
      vendor_id: invoice.vendor_id,
      wedding_id: invoice.wedding_id,
      kind: "solde",
      method: "virement",
      amount_cents: rest,
      paid_on: new Date().toISOString().slice(0, 10),
    });
    if (error && !relationMissing(error)) return;
  }
  await supabase.from("invoices").update({ status: "paid" }).eq("id", id);
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath("/espace");
  revalidatePath("/tresorerie");
}

export async function recordPayment(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const invoiceId = String(formData.get("invoice_id") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const method = String(formData.get("method") ?? "");
  const paidOn = frenchDateToIso(String(formData.get("paid_on") ?? ""));
  const cents = eurosToCents(String(formData.get("amount") ?? ""));
  if (!isPaymentKind(kind) || !isPaymentMethod(method)) return { error: "Choisissez le type et le moyen de paiement." };
  if (cents === null || cents <= 0) return { error: "Indiquez un montant en euros." };
  if (!paidOn) return { error: "Indiquez la date du paiement au format jj/mm/aaaa." };
  const supabase = await createClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, vendor_id, wedding_id, amount_cents")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice || invoice.wedding_id !== weddingId || invoice.vendor_id !== session.vendor.id) {
    return { error: "Facture introuvable." };
  }
  const { data: rows, error: paymentsError } = await supabase.from("invoice_payments").select("amount_cents").eq("invoice_id", invoiceId);
  if (relationMissing(paymentsError)) return { error: "Les paiements ne sont pas encore ouverts." };
  const paid = (rows ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const rest = remainingCents(invoice.amount_cents, paid);
  if (rest <= 0) return { error: "Cette facture est déjà acquittée." };
  if (cents > rest) return { error: `Il reste ${formatEuros(rest)}.` };
  const { error } = await supabase.from("invoice_payments").insert({
    invoice_id: invoiceId,
    vendor_id: invoice.vendor_id,
    wedding_id: invoice.wedding_id,
    kind,
    method,
    amount_cents: cents,
    paid_on: paidOn,
  });
  if (error) return { error: messageFromError(error) };
  if (invoiceSettled(invoice.amount_cents, paid + cents)) {
    await supabase.from("invoices").update({ status: "paid" }).eq("id", invoiceId);
  }
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath("/espace");
  revalidatePath("/tresorerie");
  return { success: invoiceSettled(invoice.amount_cents, paid + cents) ? "Paiement enregistré. Facture acquittée." : "Paiement enregistré." };
}

export async function saveBillingIdentity(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const siret = String(formData.get("siret") ?? "").replace(/\s/g, "");
  const legalAddress = String(formData.get("legal_address") ?? "").trim();
  const paymentTerms = String(formData.get("payment_terms") ?? "").trim();
  const vatExempt = formData.get("vat_exempt") === "on";
  if (siret && !/^\d{14}$/.test(siret)) return { error: "Le SIRET comporte 14 chiffres." };
  if (legalAddress.length > 240) return { error: "L'adresse est trop longue." };
  if (paymentTerms.length < 2 || paymentTerms.length > 240) return { error: "Indiquez les conditions de paiement." };
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_billing_identity").upsert(
    {
      vendor_id: session.vendor.id,
      siret,
      legal_address: legalAddress,
      vat_exempt: vatExempt,
      payment_terms: paymentTerms,
      legal_name: String(formData.get("legal_name") ?? "").trim() || undefined,
    } as never,
    { onConflict: "vendor_id" },
  );
  if (error) {
    if (relationMissing(error)) return { error: "Les mentions légales ne sont pas encore ouvertes." };
    return { error: messageFromError(error) };
  }
  revalidatePath("/reglages");
  return { success: "Mentions de facture enregistrées." };
}

export async function createDeposit(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const cents = eurosToCents(String(formData.get("amount") ?? ""));
  const due = frenchDateToIso(String(formData.get("due_on") ?? ""));
  if (cents === null || cents <= 0) return { error: "Indiquez le montant de l'acompte." };
  if (!due) return { error: "Indiquez l'échéance au format jj/mm/aaaa." };
  const supabase = await createClient();
  const { error } = await supabase.from("deposits").insert({
    wedding_id: weddingId,
    vendor_id: session.vendor.id,
    amount_cents: cents,
    due_on: due,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/devis`);
  return { success: "Acompte noté." };
}

export async function payDeposit(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: deposit } = await supabase.from("deposits").select("*").eq("id", id).maybeSingle();
  if (!deposit || deposit.status === "paid") redirect(`/mariage/${weddingId}/devis`);
  if (!stripeEnabled()) redirect(`/mariage/${weddingId}/devis?paiement=ferme`);
  const { data: vendor } = await supabase.from("vendor_profiles").select("stripe_account_id").eq("id", deposit.vendor_id).maybeSingle();
  const checkout = await createDepositCheckout({
    amountCents: deposit.amount_cents,
    title: "Acompte de mariage",
    successUrl: `${siteUrl()}/mariage/${weddingId}/devis?paiement=ok`,
    cancelUrl: `${siteUrl()}/mariage/${weddingId}/devis?paiement=annule`,
    vendorAccount: vendor?.stripe_account_id ?? null,
  });
  if (!checkout.url) redirect(`/mariage/${weddingId}/devis?paiement=ferme`);
  await supabase.from("deposits").update({ stripe_session_id: "checkout" }).eq("id", deposit.id);
  redirect(checkout.url);
}

export async function submitReview(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const vendorId = String(formData.get("vendor_id") ?? "");
  const rating = Number(formData.get("rating") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Choisissez une note de 1 à 5." };
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({
    wedding_id: weddingId,
    vendor_id: vendorId,
    author_id: session.userId,
    rating,
    body,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}`);
  revalidatePath(`/mariage/${weddingId}/avis`);
  return { success: "Avis envoyé. Il est publié sur la vitrine du prestataire." };
}

export async function flagReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé au prestataire." };
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const comment = String(formData.get("comment") ?? "").trim();
  if (!id) return { error: "Avis introuvable." };
  if (!isReviewFlagReason(reason)) return { error: "Choisissez un motif de signalement." };
  if (comment.length < 2) return { error: "Ajoutez un commentaire de signalement." };
  const supabase = await createClient();
  const flagged = await supabase.rpc("flag_review", { p_id: id, p_reason: reason, p_comment: comment });
  if (flagged.error) {
    if (relationMissing(flagged.error)) return { error: "Le signalement des avis n'est pas encore ouvert." };
    return { error: messageFromError(flagged.error) };
  }
  if (!flagged.data) return { error: "Cet avis ne peut pas être signalé." };
  revalidatePath("/avis");
  revalidatePath("/admin");
  return { success: "Avis signalé. Il reste visible jusqu'à la décision d'un administrateur Ringlink." };
}

export async function decideReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.isAdmin) return { error: "Réservé aux administrateurs." };
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!id) return { error: "Avis introuvable." };
  if (decision !== "published" && decision !== "rejected") return { error: "Choisissez de maintenir ou de retirer l'avis." };
  const supabase = await createClient();
  const decided = await supabase.rpc("decide_review", { p_id: id, p_decision: decision, p_note: note });
  if (decided.error) {
    if (relationMissing(decided.error)) return { error: "La décision d'avis n'est pas encore ouverte." };
    return { error: messageFromError(decided.error) };
  }
  if (!decided.data) return { error: "Cet avis n'a pas pu être traité." };
  revalidatePath("/admin");
  revalidatePath("/avis");
  return { success: decision === "published" ? "Avis maintenu." : "Avis retiré de la vitrine." };
}
