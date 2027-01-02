import { documentSettingsFromSignup, mediatorNameOnly } from "@/lib/domain/company-profile";
import { DOCUMENT_SETTINGS_TITLE, parseDocumentSettings, type DocumentSettings } from "@/lib/domain/document-settings";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

function withMediatorName(settings: DocumentSettings): DocumentSettings {
  return { ...settings, mediator: mediatorNameOnly(settings.mediator, settings.mediatorWebsite) };
}

export async function loadDocumentSettings(vendorId: string): Promise<DocumentSettings> {
  const supabase = serviceClient() ?? (await createClient());
  const { data } = await supabase
    .from("vendor_document_templates")
    .select("note")
    .eq("vendor_id", vendorId)
    .eq("title", DOCUMENT_SETTINGS_TITLE)
    .maybeSingle();
  if (data?.note) return withMediatorName(parseDocumentSettings(data.note));
  const [{ data: activity }, { data: identity }] = await Promise.all([
    supabase.from("vendor_activity").select("legal_status, vat_franchise").eq("vendor_id", vendorId).maybeSingle(),
    supabase.from("vendor_billing_identity").select("*").eq("vendor_id", vendorId).maybeSingle(),
  ]);
  if (!activity) return parseDocumentSettings(null);
  const identityRow = identity as { vat_exempt?: boolean; mediator_name?: string; mediator_website?: string } | null;
  return documentSettingsFromSignup({
    legalStatus: activity.legal_status,
    vatFranchise: identityRow?.vat_exempt ?? activity.vat_franchise,
    mediatorName: identityRow?.mediator_name ?? "",
    mediatorWebsite: identityRow?.mediator_website ?? "",
  });
}

export async function saveDocumentSettings(vendorId: string, settings: DocumentSettings): Promise<string | null> {
  const supabase = await createClient();
  const note = JSON.stringify(settings);
  const { data } = await supabase
    .from("vendor_document_templates")
    .select("id")
    .eq("vendor_id", vendorId)
    .eq("title", DOCUMENT_SETTINGS_TITLE)
    .maybeSingle();
  if (data?.id) {
    const { error } = await supabase.from("vendor_document_templates").update({ note }).eq("id", data.id).eq("vendor_id", vendorId);
    return error?.message ?? null;
  }
  const { error } = await supabase.from("vendor_document_templates").insert({
    vendor_id: vendorId,
    title: DOCUMENT_SETTINGS_TITLE,
    note,
    required: false,
    position: 9999,
  });
  return error?.message ?? null;
}
