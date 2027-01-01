"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/server/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function saveScoutNotes(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "vendor") return { error: "Réservé aux prestataires." };
  const weddingId = String(formData.get("wedding_id") ?? "");
  if (!weddingId) return { error: "Mariage introuvable." };
  const supabase = await createClient();
  const { error } = await supabase.from("venue_scout_notes" as never).upsert({
    wedding_id: weddingId,
    notes: String(formData.get("notes") ?? "").slice(0, 4000),
    light_morning: String(formData.get("light_morning") ?? "").slice(0, 240),
    light_golden: String(formData.get("light_golden") ?? "").slice(0, 240),
    updated_at: new Date().toISOString(),
  } as never);
  if (error) return { error: "Les notes n'ont pas pu être enregistrées." };
  revalidatePath(`/mariage/${weddingId}/reperage`);
  return { success: "Enregistré" };
}
