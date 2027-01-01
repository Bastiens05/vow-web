import { DOCUMENT_SETTINGS_TITLE, parseDocumentSettings, type DocumentSettings } from "@/lib/domain/document-settings";
import { createClient } from "@/lib/supabase/server";

export async function loadDocumentSettings(vendorId: string): Promise<DocumentSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("vendor_document_templates")
    .select("note")
    .eq("vendor_id", vendorId)
    .eq("title", DOCUMENT_SETTINGS_TITLE)
    .maybeSingle();
  return parseDocumentSettings(data?.note);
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
