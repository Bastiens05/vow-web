"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { DocumentSettings } from "@/lib/domain/document-settings";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { mediatorNameOnly, showEiFor } from "@/lib/domain/company-profile";
import { saveDocumentSettings, loadDocumentSettings } from "@/server/document-settings";
import { chooseVendorPlan } from "@/server/actions/billing";
import { requireSession } from "@/server/session";

export async function choosePlan(formData: FormData): Promise<void> {
  await chooseVendorPlan({}, formData);
}

function refresh() {
  revalidatePath("/reglages");
  revalidatePath("/dossiers");
}

export async function saveCompanyProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const businessName = String(formData.get("business_name") ?? "").trim();
  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const composedName = [firstName, lastName].filter(Boolean).join(" ");
  const fullName = composedName || String(formData.get("full_name") ?? "").trim();
  const legalForm = String(formData.get("legal_form") ?? "micro");
  const siretRaw = String(formData.get("siret") ?? "").replace(/\s/g, "");
  const sirenRaw = String(formData.get("siren") ?? "").replace(/\s/g, "");
  const { companyNumberError, sirenFromCompanyNumber } = await import("@/lib/domain/siren");
  const numberError = companyNumberError(siretRaw || sirenRaw);
  if (numberError) return { error: numberError };
  const siret = siretRaw.length === 14 ? siretRaw : sirenRaw.length === 14 ? sirenRaw : siretRaw;
  void sirenFromCompanyNumber;
  const address = String(formData.get("legal_address") ?? "").trim();
  const email = String(formData.get("contact_email") ?? "").trim();
  const phone = String(formData.get("contact_phone") ?? "").trim();
  const mediator = String(formData.get("mediator") ?? "").trim().slice(0, 240);
  const mediatorWebsite = String(formData.get("mediator_website") ?? "").trim().slice(0, 240);
  const vatExempt = String(formData.get("vat") ?? "franchise") !== "assujetti";
  const { frenchVatNumberError, normalizeVatNumber } = await import("@/lib/domain/company-profile");
  const vatNumber = vatExempt ? "" : normalizeVatNumber(String(formData.get("vat_number") ?? ""));
  if (!vatExempt) {
    const vatError = frenchVatNumberError(vatNumber, siret);
    if (vatError) return { error: vatError };
  }
  if (businessName.length < 2) return { error: "Indiquez le nom commercial." };
  if (fullName.length < 2) return { error: "Indiquez le nom et le prénom." };
  if (firstName.length < 1 || lastName.length < 1) return { error: "Indiquez le prénom et le nom." };
  const supabase = await createClient();
  const [{ data: savedProfile, error: profileError }, { error: vendorError }] = await Promise.all([
    supabase.from("profiles").update({ full_name: fullName }).eq("id", session.userId).select("full_name").maybeSingle(),
    supabase
      .from("vendor_profiles")
      .update({ business_name: businessName, contact_email: email, contact_phone: phone })
      .eq("id", session.vendor.id),
  ]);
  if (profileError || vendorError) return { error: messageFromError(profileError ?? vendorError) };
  if (!savedProfile || savedProfile.full_name !== fullName) return { error: "Le nom et le prénom n’ont pas pu être enregistrés." };
  const { error: identityError } = await supabase.from("vendor_billing_identity").upsert(
    {
      vendor_id: session.vendor.id,
      siret,
      legal_address: address,
      vat_exempt: vatExempt,
      vat_number: vatNumber,
      payment_terms: "Paiement à réception",
      legal_name: fullName,
    } as never,
    { onConflict: "vendor_id" },
  );
  if (identityError) return { error: messageFromError(identityError) };
  const current = await loadDocumentSettings(session.vendor.id);
  const legalStatus =
    legalForm === "micro"
      ? "auto_entreprise"
      : legalForm === "ei"
        ? "ei_reel"
        : legalForm === "societe"
          ? "autre"
          : legalForm;
  const { data: activity } = await supabase.from("vendor_activity").select("urssaf_nature, has_accountant").eq("vendor_id", session.vendor.id).maybeSingle();
  await supabase.from("vendor_activity").upsert({
    vendor_id: session.vendor.id,
    legal_status: legalStatus,
    urssaf_nature: activity?.urssaf_nature ?? "liberal",
    vat_franchise: vatExempt,
    has_accountant: activity?.has_accountant ?? false,
  });
  await saveDocumentSettings(session.vendor.id, {
    ...current,
    legalForm:
      legalForm === "ei" || legalForm === "societe" || legalForm === "eurl" || legalForm === "sasu" || legalForm === "sarl" || legalForm === "sas"
        ? legalForm
        : "micro",
    vatFranchise: vatExempt,
    showEi: showEiFor(
      legalForm === "ei" || legalForm === "societe" || legalForm === "eurl" || legalForm === "sasu" || legalForm === "sarl" || legalForm === "sas"
        ? legalForm
        : "micro",
    ),
    mediator: mediatorNameOnly(mediator, mediatorWebsite),
    mediatorWebsite,
  });
  refresh();
  revalidatePath("/espace");
  revalidatePath("/reglages", "page");
  return { success: "Modifications enregistrées" };
}

export async function saveDocumentPrefs(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const current = await loadDocumentSettings(session.vendor.id);
  const next: DocumentSettings = {
    ...current,
    vatFranchise: formData.get("vat_franchise") === "on",
    vatMention: "cibs",
    insurance: String(formData.get("insurance") ?? "").trim().slice(0, 180),
    eSign: formData.get("e_sign") === "on",
    openTracking: formData.get("open_tracking") === "on",
    autoSchedule: formData.get("auto_schedule") === "on",
    cgvAnnex: formData.get("cgv_annex") === "on",
    albumExclusion: formData.get("album_exclusion") === "on",
    showGuarantee: true,
    mediator: String(formData.get("mediator") ?? current.mediator).trim().slice(0, 240),
  };
  const error = await saveDocumentSettings(session.vendor.id, next);
  if (error) return { error };
  const supabase = await createClient();
  await supabase.from("vendor_billing_identity").upsert(
    {
      vendor_id: session.vendor.id,
      vat_exempt: next.vatFranchise,
      payment_terms: "Paiement à réception",
    },
    { onConflict: "vendor_id" },
  );
  refresh();
  return { success: "Réglages des documents enregistrés." };
}

export async function saveNotifyPrefs(formData: FormData): Promise<void> {
  await saveNotifyPrefsState({}, formData);
}

export async function saveNotifyPrefsState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      notify_in_app: formData.get("notify_in_app") === "on",
      notify_email: formData.get("notify_email") === "on",
      notify_push: false,
      notify_reminders: formData.get("notify_reminders") === "on",
    })
    .eq("id", session.userId);
  if (error) return { error: "Les notifications n'ont pas pu être enregistrées." };
  const { NOTIFICATION_EVENTS } = await import("@/lib/domain/notifications");
  for (const event of NOTIFICATION_EVENTS) {
    await supabase.from("notification_preferences" as never).upsert(
      {
        user_id: session.userId,
        event_type: event.id,
        in_app: formData.get(`in_app_${event.id}`) === "on",
        email: "lockedEmail" in event && event.lockedEmail ? true : formData.get(`email_${event.id}`) === "on",
        updated_at: new Date().toISOString(),
      } as never,
      { onConflict: "user_id,event_type" },
    );
  }
  refresh();
  return { success: "Enregistré" };
}

export async function saveOfferState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await saveOffer(formData);
  return { success: "Enregistré" };
}

export async function saveOffer(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const title = String(formData.get("title") ?? "").trim();
  const price = String(formData.get("price") ?? "").replace(",", ".");
  const cents = Math.round(Number(price) * 100);
  if (title.length < 2 || !Number.isFinite(cents) || cents < 0) return;
  const supabase = await createClient();
  await supabase.from("vendor_offers").insert({
    vendor_id: session.vendor.id,
    title,
    description: String(formData.get("description") ?? "").trim(),
    price_cents: cents,
  });
  refresh();
}

export async function saveFormulesState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await saveFormules(formData);
  return { success: "Enregistré" };
}

export async function saveFormules(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const supabase = await createClient();
  const ids = formData.getAll("formula_id").map(String);
  for (const id of ids) {
    const title = String(formData.get(`formula_title_${id}`) ?? "").trim();
    const description = String(formData.get(`formula_description_${id}`) ?? "").trim();
    const price = String(formData.get(`formula_price_${id}`) ?? "").replace(",", ".");
    const cents = Math.round(Number(price) * 100);
    if (title.length < 2 || !Number.isFinite(cents) || cents < 0) continue;
    await supabase
      .from("vendor_offers")
      .update({ title, description, price_cents: cents })
      .eq("id", id)
      .eq("vendor_id", session.vendor.id);
  }
  const optionCount = Number(formData.get("option_count") ?? 0);
  const options = [];
  for (let index = 0; index < optionCount; index += 1) {
    const title = String(formData.get(`option_title_${index}`) ?? "").trim();
    const description = String(formData.get(`option_description_${index}`) ?? "").trim();
    const price = String(formData.get(`option_price_${index}`) ?? "").replace(",", ".");
    const cents = Math.round(Number(price) * 100);
    if (title.length < 2 || !Number.isFinite(cents) || cents < 0) continue;
    options.push({ title, description, priceCents: cents });
  }
  const { replaceOfferOptions } = await import("@/server/offer-catalog");
  await replaceOfferOptions(session.vendor.id, options);
  await saveOfferVat(formData);
}

export async function saveOfferVat(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const current = await loadDocumentSettings(session.vendor.id);
  const vatFranchise = String(formData.get("vat") ?? "franchise") !== "assujetti";
  const vatMention = "cibs";
  await saveDocumentSettings(session.vendor.id, { ...current, vatFranchise, vatMention });
  const supabase = await createClient();
  await supabase.from("vendor_billing_identity").upsert(
    { vendor_id: session.vendor.id, vat_exempt: vatFranchise },
    { onConflict: "vendor_id" },
  );
  refresh();
}

export async function savePaymentPrefsState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await savePaymentPrefs(formData);
  return { success: "Enregistré" };
}

export async function savePaymentPrefs(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const current = await loadDocumentSettings(session.vendor.id);
  const deposit = Number(formData.get("deposit_percent") ?? 30);
  await saveDocumentSettings(session.vendor.id, {
    ...current,
    depositPercent: [20, 30, 40].includes(deposit) ? deposit : 30,
  });
  const terms = String(formData.get("payment_terms") ?? "").trim() || "Paiement à réception";
  const supabase = await createClient();
  await supabase.from("vendor_billing_identity").upsert(
    { vendor_id: session.vendor.id, payment_terms: terms, vat_exempt: current.vatFranchise },
    { onConflict: "vendor_id" },
  );
  refresh();
}

export async function cancelSoon(): Promise<void> {
  redirect("/abonnement");
}
