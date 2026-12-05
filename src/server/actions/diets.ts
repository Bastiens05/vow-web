"use server";

import { revalidatePath } from "next/cache";
import { DIET_SHARE, dietNoteIssue, isDiet, parseAllergens, sharedDietSummary, type Allergen, type Diet, type DietGuest } from "@/lib/domain/diets";
import { factsFromJson, type ProfileFacts } from "@/lib/domain/profile";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PENDING = "Les régimes seront enregistrés dès que la base aura été mise à jour.";

function relationMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (/guest_diets/i.test(message) && /schema cache|does not exist|could not find/i.test(message))
  );
}

export async function listGuestDiets(weddingId: string): Promise<{ rows: DietGuest[]; pending: boolean }> {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return { rows: [], pending: false };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guest_diets")
    .select("guest_id, full_name, diet, allergens, note")
    .eq("wedding_id", weddingId)
    .order("full_name");
  if (error) return { rows: [], pending: relationMissing(error) };
  const rows: DietGuest[] = [];
  for (const row of data ?? []) {
    const allergens = parseAllergens(row.allergens ?? []) ?? [];
    rows.push({
      guestId: row.guest_id,
      fullName: row.full_name,
      diet: isDiet(row.diet) ? row.diet : "none",
      allergens,
      note: row.note,
      recorded: true,
    });
  }
  return { rows, pending: false };
}

async function coupleClient(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return null;
  return createClient();
}

export async function saveGuestDiet(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const guestId = String(formData.get("guest_id") ?? "");
  const dietValue = String(formData.get("diet") ?? "");
  const note = String(formData.get("note") ?? "");
  if (!UUID.test(guestId)) return { error: "Invité introuvable." };
  if (!isDiet(dietValue)) return { error: "Choisissez un régime." };
  const allergens = parseAllergens(formData.getAll("allergens").map(String));
  if (!allergens) return { error: "Allergène inconnu." };
  const noteIssue = dietNoteIssue(note);
  if (noteIssue) return { error: noteIssue };

  const { data: guest, error: guestError } = await supabase
    .from("guests")
    .select("id, full_name, wedding_id")
    .eq("id", guestId)
    .eq("wedding_id", weddingId)
    .maybeSingle();
  if (guestError) return { error: messageFromError(guestError) };
  if (!guest) return { error: "Invité introuvable." };

  const diet: Diet = dietValue;
  const codes: Allergen[] = allergens;
  const { error } = await supabase.from("guest_diets").upsert(
    {
      guest_id: guest.id,
      wedding_id: guest.wedding_id,
      full_name: guest.full_name,
      diet,
      allergens: codes,
      note: note.trim(),
    },
    { onConflict: "guest_id" },
  );
  if (error) return { error: relationMissing(error) ? PENDING : messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/regimes`);
  return { success: "Enregistré." };
}

export async function setDietShare(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const share = formData.get("diet_share") === "on";
  const listed = await listGuestDiets(weddingId);
  const summary = share ? sharedDietSummary(listed.rows) : "";
  const { data: existing } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  const facts: ProfileFacts = { ...factsFromJson(existing?.facts), [DIET_SHARE]: share ? "oui" : "", diets: summary };
  const { error } = await supabase.from("wedding_profile").upsert({
    wedding_id: weddingId,
    facts,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/regimes`);
  revalidatePath(`/mariage/${weddingId}/pratique`);
  return { success: share ? "Les totaux sont partagés avec le traiteur. Aucun nom n'est envoyé." : "Le partage des régimes est retiré." };
}
