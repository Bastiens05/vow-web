"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";
import { vendorWriteBlockedMessage } from "@/server/vendor-write";

export async function saveAiSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const blocked = await vendorWriteBlockedMessage();
  if (blocked) return { error: blocked };
  const enabled = formData.get("enabled") === "on";
  const supabase = await createClient();
  const saved = await supabase.from("vendor_ai_settings" as never).upsert({
    vendor_id: session.vendor.id,
    enabled,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
    info_version: "ia-2027-01-01",
  } as never);
  if (saved.error) return { error: saved.error.message || "L'enregistrement a échoué." };
  const history = await supabase.from("vendor_ai_settings_history" as never).insert({
    vendor_id: session.vendor.id,
    enabled,
    updated_by: session.userId,
    info_version: "ia-2027-01-01",
  } as never);
  if (history.error) return { error: history.error.message || "L'historique n'a pas pu être enregistré." };
  revalidatePath("/reglages");
  return { success: "Enregistré" };
}

export async function savePhotoPublish(formData: FormData): Promise<void> {
  await requireSession();
  const blocked = await vendorWriteBlockedMessage();
  if (blocked) return;
  const weddingId = String(formData.get("wedding_id") ?? "");
  if (!weddingId) return;
  const supabase = await createClient();
  await supabase.from("weddings").update({ photo_publish_ok: formData.get("photo_publish_ok") === "on" } as never).eq("id", weddingId);
  revalidatePath(`/mariage/${weddingId}`);
}
