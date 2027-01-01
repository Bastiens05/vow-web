"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function saveAiSettings(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.vendor) return;
  const enabled = formData.get("enabled") === "on";
  const supabase = await createClient();
  await supabase.from("vendor_ai_settings" as never).upsert({
    vendor_id: session.vendor.id,
    enabled,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
    info_version: "ia-2027-01-01",
  } as never);
  await supabase.from("vendor_ai_settings_history" as never).insert({
    vendor_id: session.vendor.id,
    enabled,
    updated_by: session.userId,
    info_version: "ia-2027-01-01",
  } as never);
  revalidatePath("/reglages");
}

export async function savePhotoPublish(formData: FormData): Promise<void> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  if (!weddingId) return;
  const supabase = await createClient();
  await supabase.from("weddings").update({ photo_publish_ok: formData.get("photo_publish_ok") === "on" } as never).eq("id", weddingId);
  revalidatePath(`/mariage/${weddingId}`);
}
