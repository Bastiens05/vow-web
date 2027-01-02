"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { docusealConfigured } from "@/lib/domain/contract-sign";
import { formatEuros } from "@/lib/domain/money";
import {
  depositCentsFromQuote,
  legacyQuoteLine,
  parseQuoteLinesFromForm,
  quoteTotals,
  validityDate,
} from "@/lib/domain/quote-lines";
import { quoteLegalMentions } from "@/lib/domain/quote-legal";
import { messageFromError } from "@/lib/errors";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { createDocusealPdfSubmission } from "@/server/docuseal";
import {
  contractPdfBytes,
  generateContractDraft,
  loadQuoteLines,
  relationMissing,
  replaceQuoteLines,
  writeQuoteSchedule,
} from "@/server/quote-cycle";
import { requireSession } from "@/server/session";
import { loadDocumentSettings } from "@/server/document-settings";
import { stripeEnabled } from "@/server/stripe";

function revalidateCycle(weddingId: string) {
  revalidatePath("/dossiers");
  revalidatePath(`/mariage/${weddingId}/devis`);
  revalidatePath(`/mariage/${weddingId}/documents`);
  revalidatePath(`/mariage/${weddingId}`);
  revalidatePath("/reglages");
}

async function nextQuoteNumber(vendorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("quotes").select("number").eq("vendor_id", vendorId).order("number", { ascending: false }).limit(1);
  return (data?.[0]?.number ?? 0) + 1;
}

export async function saveCatalogItem(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(String(formData.get("price") ?? "").replace(",", "."));
  const quantity = Number(String(formData.get("quantity") ?? "1").replace(",", "."));
  const kind = String(formData.get("kind") ?? "service");
  if (title.length < 2) return { error: "Donnez un titre à la prestation." };
  if (!Number.isFinite(price) || price < 0) return { error: "Indiquez un prix en euros." };
  const supabase = await createClient();
  const { error } = await supabase.from("quote_catalog_items").insert({
    vendor_id: session.vendor.id,
    title,
    description,
    unit_price_cents: Math.round(price * 100),
    default_quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    kind: ["service", "option", "copyright", "generic"].includes(kind) ? kind : "generic",
  });
  if (error) return { error: relationMissing(error) ? "Le catalogue n'est pas encore ouvert." : messageFromError(error) };
  revalidatePath("/mariage");
  revalidatePath("/reglages");
  return { success: "Prestation ajoutée au catalogue." };
}

export async function saveContractTemplate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const title = String(formData.get("title") ?? "").trim() || "Contrat de prestation";
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 20) return { error: "Rédigez le modèle de contrat." };
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_contract_templates").upsert({
    vendor_id: session.vendor.id,
    title,
    body,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: relationMissing(error) ? "Le modèle de contrat n'est pas encore ouvert." : messageFromError(error) };
  revalidatePath("/reglages");
  return { success: "Modèle de contrat enregistré." };
}

export async function saveQuoteDraft(weddingId: string, quoteId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Complétez d'abord votre vitrine." };
  const title = String(formData.get("title") ?? "").trim();
  if (title.length < 2) return { error: "Donnez un titre au devis." };
  const lines = parseQuoteLinesFromForm(formData);
  const amountRaw = String(formData.get("amount") ?? "");
  const fallback = amountRaw ? Math.round(Number(amountRaw.replace(",", ".")) * 100) : 0;
  const discountKind = formData.get("discount_kind") === "amount" ? "amount" : "percent";
  const discountValue =
    discountKind === "amount"
      ? Math.round(Number(String(formData.get("discount_value") ?? "0").replace(",", ".")) * 100)
      : Number(formData.get("discount_value") ?? 0);
  const totals = lines.length
    ? quoteTotals(lines, { kind: discountKind, value: Number.isFinite(discountValue) ? discountValue : 0 })
    : null;
  const total = totals ? totals.totalCents : fallback;
  if (!Number.isFinite(total) || total < 0) return { error: "Indiquez un montant en euros." };
  const depositKind = formData.get("deposit_kind") === "amount" ? "amount" : "percent";
  const depositValue =
    depositKind === "amount"
      ? Math.round(Number(String(formData.get("deposit_value") ?? "0").replace(",", ".")) * 100)
      : Number(formData.get("deposit_value") ?? 30);
  const notes = String(formData.get("notes") ?? "").trim();
  const settings = await loadDocumentSettings(session.vendor.id);
  const supabase = await createClient();
  const { data: wedding } = await supabase.from("weddings").select("wedding_date").eq("id", weddingId).maybeSingle();
  const issued = new Date().toISOString().slice(0, 10);
  const validUntil = String(formData.get("valid_until") ?? "") || validityDate(issued, 31);
  let id = quoteId;
  if (!id) {
    const inserted = await supabase
      .from("quotes")
      .insert({
        wedding_id: weddingId,
        vendor_id: session.vendor.id,
        number: await nextQuoteNumber(session.vendor.id),
        title,
        amount_cents: total,
        valid_until: validUntil,
        notes,
        deposit_kind: depositKind,
        deposit_value: Number.isFinite(depositValue) ? depositValue : 30,
        discount_kind: discountKind,
        discount_value: Number.isFinite(discountValue) ? discountValue : 0,
        vat_exempt: settings.vatFranchise,
        vat_rate: settings.vatFranchise ? 0 : 20,
      })
      .select("id, number")
      .maybeSingle();
    if (inserted.error || !inserted.data) {
      return { error: inserted.error ? messageFromError(inserted.error) : "Le devis n'a pas été créé." };
    }
    id = inserted.data.id;
  } else {
    const { data: existing } = await supabase.from("quotes").select("id, vendor_id, status").eq("id", id).maybeSingle();
    if (!existing || existing.vendor_id !== session.vendor.id || existing.status !== "draft") {
      return { error: "Ce devis ne peut plus être modifié." };
    }
    const { error } = await supabase
      .from("quotes")
      .update({
        title,
        amount_cents: total,
        valid_until: validUntil,
        notes,
        deposit_kind: depositKind,
        deposit_value: Number.isFinite(depositValue) ? depositValue : 30,
        discount_kind: discountKind,
        discount_value: Number.isFinite(discountValue) ? discountValue : 0,
        vat_exempt: settings.vatFranchise,
        vat_rate: settings.vatFranchise ? 0 : 20,
      })
      .eq("id", id);
    if (error) return { error: messageFromError(error) };
  }
  const toSave = lines.length ? lines : [legacyQuoteLine(title, total)];
  const lineError = await replaceQuoteLines(id, toSave);
  if (lineError && !relationMissing({ message: lineError })) return { error: lineError };
  await writeQuoteSchedule({
    quoteId: id,
    totalCents: total,
    depositKind,
    depositValue: Number.isFinite(depositValue) ? depositValue : 30,
    weddingDate: wedding?.wedding_date ?? null,
    issuedOn: issued,
  });
  const { data: saved } = await supabase.from("quotes").select("number").eq("id", id).maybeSingle();
  const mentions = quoteLegalMentions({
    validUntil,
    vatExempt: settings.vatFranchise,
    vatRate: settings.vatFranchise ? 0 : 20,
    vatMention: settings.vatMention,
    includeCopyright: session.vendor.category === "photographer",
    weddingDate: wedding?.wedding_date ?? "date à fixer",
    quoteLabel: String(saved?.number ?? ""),
  }).join("\n");
  await supabase.from("quotes").update({ legal_mentions: mentions }).eq("id", id);
  revalidateCycle(weddingId);
  redirect(`/mariage/${weddingId}/devis/${id}`);
}

export async function duplicateQuote(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const quoteId = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id) return;
  const inserted = await supabase
    .from("quotes")
    .insert({
      wedding_id: quote.wedding_id,
      vendor_id: quote.vendor_id,
      number: await nextQuoteNumber(session.vendor.id),
      title: `${quote.title} (copie)`,
      amount_cents: quote.amount_cents,
      valid_until: quote.valid_until,
      notes: quote.notes,
      legal_mentions: quote.legal_mentions,
      deposit_kind: quote.deposit_kind,
      deposit_value: quote.deposit_value,
      discount_kind: quote.discount_kind,
      discount_value: quote.discount_value,
      vat_exempt: quote.vat_exempt,
      vat_rate: quote.vat_rate,
      source_quote_id: quote.id,
    })
    .select("id")
    .maybeSingle();
  if (!inserted.data) return;
  const lines = await loadQuoteLines(quote.id);
  await replaceQuoteLines(inserted.data.id, lines.length ? lines : [legacyQuoteLine(quote.title, quote.amount_cents)]);
  revalidateCycle(weddingId);
  redirect(`/mariage/${weddingId}/devis/${inserted.data.id}`);
}

export async function saveQuoteAsTemplate(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const quoteId = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", quoteId).maybeSingle();
  if (!quote || quote.vendor_id !== session.vendor.id) return;
  const inserted = await supabase
    .from("quote_templates")
    .insert({
      vendor_id: session.vendor.id,
      title: quote.title,
      notes: quote.notes ?? "",
      legal_mentions: quote.legal_mentions ?? "",
      deposit_kind: quote.deposit_kind ?? "percent",
      deposit_value: quote.deposit_value ?? 30,
      discount_kind: quote.discount_kind ?? "percent",
      discount_value: quote.discount_value ?? 0,
    })
    .select("id")
    .maybeSingle();
  if (!inserted.data) return;
  const lines = await loadQuoteLines(quote.id);
  if (lines.length) {
    await supabase.from("quote_template_lines").insert(
      lines.map((line, index) => ({
        template_id: inserted.data!.id,
        catalog_item_id: line.catalogItemId || null,
        kind: line.kind,
        title: line.title,
        description: line.description,
        quantity: line.quantity,
        unit_price_cents: line.unitPriceCents,
        discount_percent: line.discountPercent,
        discount_cents: line.discountCents ?? 0,
        optional: line.optional,
        sort_order: index,
      })),
    );
  }
  revalidatePath("/reglages");
}

export async function createQuoteFromTemplate(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const templateId = String(formData.get("template_id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: template } = await supabase.from("quote_templates").select("*").eq("id", templateId).maybeSingle();
  if (!template || template.vendor_id !== session.vendor.id) return;
  const { data: lines } = await supabase.from("quote_template_lines").select("*").eq("template_id", templateId).order("sort_order");
  const mapped = (lines ?? []).map((line) => ({
    kind: line.kind as "service" | "option" | "copyright" | "generic",
    title: line.title,
    description: line.description,
    quantity: Number(line.quantity),
    unitPriceCents: line.unit_price_cents,
    discountPercent: Number(line.discount_percent),
    discountCents: Number(line.discount_cents ?? 0),
    optional: line.optional,
    selected: !line.optional,
    catalogItemId: line.catalog_item_id,
  }));
  const total = mapped.length
    ? quoteTotals(mapped, {
        kind: template.discount_kind === "amount" ? "amount" : "percent",
        value: template.discount_value ?? 0,
      }).totalCents
    : 0;
  const inserted = await supabase
    .from("quotes")
    .insert({
      wedding_id: weddingId,
      vendor_id: session.vendor.id,
      number: await nextQuoteNumber(session.vendor.id),
      title: template.title,
      amount_cents: total,
      notes: template.notes,
      legal_mentions: template.legal_mentions,
      deposit_kind: template.deposit_kind,
      deposit_value: template.deposit_value,
      discount_kind: template.discount_kind ?? "percent",
      discount_value: template.discount_value ?? 0,
      template_id: template.id,
      valid_until: validityDate(new Date().toISOString().slice(0, 10), template.validity_days),
    })
    .select("id")
    .maybeSingle();
  if (!inserted.data) return;
  await replaceQuoteLines(inserted.data.id, mapped);
  revalidateCycle(weddingId);
  redirect(`/mariage/${weddingId}/devis/${inserted.data.id}`);
}

export async function saveContractBody(contractId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé au prestataire." };
  const body = String(formData.get("body") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (body.length < 20) return { error: "Le contrat est trop court." };
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract || contract.vendor_id !== session.vendor.id) return { error: "Contrat introuvable." };
  if (contract.status !== "draft") return { error: "Le contrat a déjà été envoyé." };
  const { error } = await supabase
    .from("wedding_contracts")
    .update({ body, title: title || contract.title, updated_at: new Date().toISOString() })
    .eq("id", contractId);
  if (error) return { error: messageFromError(error) };
  revalidateCycle(contract.wedding_id);
  return { success: "Contrat enregistré. Rien n'a été envoyé au couple." };
}

export async function sendContract(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const contractId = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract || contract.vendor_id !== session.vendor.id || contract.status !== "draft") return;
  const pdf = await contractPdfBytes(contractId);
  if (!pdf) return;
  const path = `${contract.wedding_id}/${session.userId}/${pdf.fileName}`;
  await supabase.storage.from("wedding-documents").upload(path, pdf.bytes, { contentType: "application/pdf", upsert: true });
  const stored = await supabase
    .from("documents")
    .insert({
      wedding_id: contract.wedding_id,
      uploaded_by: session.userId,
      storage_path: path,
      file_name: pdf.fileName,
      mime_type: "application/pdf",
      size_bytes: pdf.bytes.byteLength,
    })
    .select("id")
    .maybeSingle();
  const { data: members } = await supabase.from("wedding_members").select("user_id, member_role").eq("wedding_id", contract.wedding_id);
  const signers = [
    { user_id: session.userId, role: "vendor", display_name: session.vendor.business_name || session.profile.full_name },
    ...(members ?? [])
      .filter((member) => member.member_role === "couple")
      .map((member) => ({ user_id: member.user_id, role: "couple", display_name: "" })),
  ];
  await supabase.from("contract_signers").delete().eq("contract_id", contractId);
  await supabase.from("contract_signers").insert(
    signers.map((signer) => ({
      contract_id: contractId,
      wedding_id: contract.wedding_id,
      user_id: signer.user_id,
      role: signer.role,
      display_name: signer.display_name,
    })),
  );
  let submissionId = "";
  if (docusealConfigured()) {
    const emails = await Promise.all(
      signers.map(async (signer) => {
        const { data: profile } = await supabase.from("profiles").select("email, full_name").eq("id", signer.user_id).maybeSingle();
        return {
          role: signer.role === "vendor" ? "Prestataire" : "Marie",
          email: profile?.email ?? "",
          name: profile?.full_name || signer.display_name,
          externalId: signer.user_id,
        };
      }),
    );
    const submission = await createDocusealPdfSubmission({
      name: contract.title,
      pdfBase64: Buffer.from(pdf.bytes).toString("base64"),
      submitters: emails.filter((row) => row.email),
      completedRedirectUrl: `${siteUrl()}/mariage/${contract.wedding_id}/contrat/${contractId}`,
    });
    submissionId = submission?.id ?? "";
  }
  await supabase
    .from("wedding_contracts")
    .update({
      status: "sent",
      sent_at: new Date().toISOString(),
      document_id: stored.data?.id ?? null,
      pdf_sha256: pdf.sha256,
      docuseal_submission_id: submissionId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", contractId);
  const { notifyUser } = await import("@/server/notify");
  const { notificationEmails } = await import("@/lib/domain/notification-emails");
  for (const member of members ?? []) {
    if (member.member_role !== "couple") continue;
    const { data: profile } = await supabase.from("profiles").select("full_name, email").eq("id", member.user_id).maybeSingle();
    const mail = notificationEmails.contractSent({
      firstName: (profile?.full_name || "Bonjour").split(" ")[0] || "Bonjour",
      vendor: session.vendor.business_name || "Votre prestataire",
    });
    await notifyUser({
      userId: member.user_id,
      authorId: session.userId,
      weddingId: contract.wedding_id,
      eventType: "contract_sent",
      eventKey: `${contractId}:sent`,
      body: mail.heading,
      href: `/mariage/${contract.wedding_id}/contrat/${contractId}`,
      email: { to: profile?.email ?? "", ...mail },
    });
  }
  revalidateCycle(contract.wedding_id);
}

export async function signContract(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  if (formData.get("consent") !== "on") return { error: "Cochez le consentement pour signer." };
  const contractId = String(formData.get("contract_id") ?? "");
  const name = String(formData.get("signer_name") ?? "").trim();
  const waiver = formData.get("withdrawal_waiver") === "on";
  const supabase = await createClient();
  const headerStore = await headers();
  const ip = (headerStore.get("x-forwarded-for") ?? "").split(",")[0]?.trim() ?? "";
  const { data: status, error } = await supabase.rpc("record_contract_signature", {
    p_contract_id: contractId,
    p_name: name,
    p_ip: ip,
    p_user_agent: headerStore.get("user-agent") ?? "",
    p_withdrawal_waiver: waiver,
  });
  if (error) return { error: messageFromError(error) };
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (contract && status === "signed") {
    await archiveSignedContract(contractId);
  }
  if (contract) revalidateCycle(contract.wedding_id);
  return { success: status === "signed" ? "Contrat signé par toutes les parties." : "Signature enregistrée." };
}

async function archiveSignedContract(contractId: string) {
  const { serviceClient } = await import("@/server/service");
  const supabase = serviceClient() ?? (await createClient());
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract) return;
  const { data: signers } = await supabase.from("contract_signers").select("*").eq("contract_id", contractId);
  const pdf = await contractPdfBytes(contractId);
  if (!pdf) return;
  const signedNote = (signers ?? [])
    .map((signer) => `${signer.role === "vendor" ? "Prestataire" : "Marié"} : ${signer.signer_name} · ${signer.signed_at ?? ""} · IP ${signer.signer_ip || "n.d."}`)
    .join("\n");
  const { buildContractPdf } = await import("@/lib/domain/contract-pdf");
  const { data: vendor } = await supabase.from("vendor_profiles").select("business_name, user_id").eq("id", contract.vendor_id).maybeSingle();
  const bytes = await buildContractPdf({
    brand: vendor?.business_name || "Prestataire",
    title: `${contract.title} — signé`,
    body: `${contract.body}\n\nSignatures\n${signedNote}`,
    footer: "Dossier de preuve Ringlink · signature électronique",
  });
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const path = `${contract.wedding_id}/contrats/${contractId}-signe.pdf`;
  await supabase.storage.from("wedding-documents").upload(path, bytes, { contentType: "application/pdf", upsert: true });
  const stored = await supabase
    .from("documents")
    .insert({
      wedding_id: contract.wedding_id,
      uploaded_by: vendor?.user_id ?? contract.vendor_id,
      storage_path: path,
      file_name: `contrat-signe-${contractId.slice(0, 8)}.pdf`,
      mime_type: "application/pdf",
      size_bytes: bytes.byteLength,
    })
    .select("id")
    .maybeSingle();
  const events = (signers ?? []).map((signer) => ({
    at: signer.signed_at,
    actor: signer.user_id,
    role: signer.role,
    name: signer.signer_name,
    ip: signer.signer_ip,
    userAgent: signer.signer_user_agent,
    pdfSha256: sha256,
    withdrawalWaiver: signer.withdrawal_waiver,
  }));
  const proof = await supabase
    .from("signature_proofs")
    .insert({
      contract_id: contractId,
      wedding_id: contract.wedding_id,
      vendor_id: contract.vendor_id,
      method: contract.docuseal_submission_id ? "docuseal" : "integrated",
      pdf_sha256: sha256,
      signed_pdf_path: path,
      withdrawal_waiver: (signers ?? []).some((signer) => signer.withdrawal_waiver),
      events,
      audit_trail: contract.docuseal_submission_id ? { submissionId: contract.docuseal_submission_id } : { method: "integrated" },
    })
    .select("id")
    .maybeSingle();
  await supabase
    .from("wedding_contracts")
    .update({
      signed_document_id: stored.data?.id ?? null,
      pdf_sha256: sha256,
      proof_id: proof.data?.id ?? null,
    })
    .eq("id", contractId);
  if (vendor?.user_id) {
    const { notifyUser } = await import("@/server/notify");
    const { notificationEmails } = await import("@/lib/domain/notification-emails");
    const { data: wedding } = await supabase.from("weddings").select("partner_one_name, partner_two_name").eq("id", contract.wedding_id).maybeSingle();
    const couple = `${wedding?.partner_one_name ?? ""} & ${wedding?.partner_two_name ?? ""}`.trim();
    const mail = notificationEmails.contractSigned({
      firstName: "Bonjour",
      couple,
      date: new Date().toLocaleDateString("fr-FR"),
    });
    await notifyUser({
      userId: vendor.user_id,
      weddingId: contract.wedding_id,
      eventType: "contract_signed",
      eventKey: `${contractId}:signed`,
      body: mail.heading,
      href: `/mariage/${contract.wedding_id}/contrat/${contractId}`,
      email: { to: "", ...mail },
    });
  }
}

export async function prepareDepositAfterSignature(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) return;
  const contractId = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: contract } = await supabase.from("wedding_contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract || contract.vendor_id !== session.vendor.id || contract.status !== "signed") return;
  const { data: quote } = await supabase.from("quotes").select("*").eq("id", contract.quote_id).maybeSingle();
  if (!quote) return;
  const { loadQuoteLines, quoteDiscountFromRow } = await import("@/server/quote-cycle");
  const { quoteTotals } = await import("@/lib/domain/quote-lines");
  const lines = await loadQuoteLines(quote.id);
  const totals = lines.length ? quoteTotals(lines, quoteDiscountFromRow(quote)) : null;
  const totalCents = totals ? totals.totalCents : quote.amount_cents;
  if (totals && totals.totalCents !== quote.amount_cents) {
    await supabase.from("quotes").update({ amount_cents: totals.totalCents }).eq("id", quote.id);
  }
  const deposit = depositCentsFromQuote({
    totalCents,
    depositKind: quote.deposit_kind === "amount" ? "amount" : "percent",
    depositValue: quote.deposit_value ?? 30,
  });
  const { data: existing } = await supabase
    .from("invoices")
    .select("id")
    .eq("quote_id", quote.id)
    .ilike("title", "Acompte%")
    .maybeSingle();
  if (!existing) {
    const { data: numbers } = await supabase.from("invoices").select("number").eq("vendor_id", session.vendor.id).order("number", { ascending: false }).limit(1);
    await supabase.from("invoices").insert({
      wedding_id: quote.wedding_id,
      vendor_id: quote.vendor_id,
      quote_id: quote.id,
      number: (numbers?.[0]?.number ?? 0) + 1,
      title: `Acompte · ${quote.title}`,
      amount_cents: deposit,
      due_on: new Date().toISOString().slice(0, 10),
    });
  }
  const link = stripeEnabled()
    ? `${siteUrl()}/mariage/${quote.wedding_id}/documents`
    : `${siteUrl()}/mariage/${quote.wedding_id}/documents?paiement=prepare`;
  await supabase.from("wedding_contracts").update({ payment_link: link }).eq("id", contractId);
  revalidateCycle(quote.wedding_id);
}

export async function ensureContractForAcceptedQuote(quoteId: string) {
  return generateContractDraft(quoteId);
}

export { formatEuros };
