"use server";

import { revalidatePath } from "next/cache";
import { findOverlaps, isBeautyService, planBackwards, type BeautySlot } from "@/lib/domain/beauty";
import { canEditBeauty, canSeeBeauty } from "@/lib/domain/trades";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

async function access(weddingId: string, write: boolean) {
  const space = await getWeddingSpace(weddingId);
  const couple = space.role === "couple" || space.actingAsCouple;
  const role = couple ? "couple" : "vendor";
  const category = couple ? null : (space.session.vendor?.category ?? null);
  const allowed = write ? canEditBeauty(role, category) : canSeeBeauty(role, category);
  if (!allowed) return null;
  return createClient();
}

function path(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/beaute`);
}

export async function saveDeparture(weddingId: string, depart: string): Promise<ActionState> {
  const supabase = await access(weddingId, true);
  if (!supabase) return { error: "Réservé aux mariés, à la coiffure et au maquillage." };
  if (!/^\d{2}:\d{2}$/.test(depart)) return { error: "Indiquez l'heure de départ." };
  const { error } = await supabase.from("beauty_plans").upsert({ wedding_id: weddingId, depart_at: depart });
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: "Heure enregistrée." };
}

export async function addBeautySlot(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await access(weddingId, true);
  if (!supabase) return { error: "Réservé aux mariés, à la coiffure et au maquillage." };
  const person = String(formData.get("person") ?? "").trim().slice(0, 80);
  const service = String(formData.get("service") ?? "");
  const duration = Number(formData.get("duration") ?? 45);
  const stylist = String(formData.get("stylist") ?? "").trim().slice(0, 80);
  if (person.length < 1 || !isBeautyService(service)) return { error: "Indiquez la personne et la prestation." };
  if (!Number.isInteger(duration) || duration < 10 || duration > 180) return { error: "La durée va de 10 à 180 minutes." };
  const { count } = await supabase.from("beauty_slots").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId);
  const { error } = await supabase.from("beauty_slots").insert({
    wedding_id: weddingId,
    person,
    service,
    duration_min: duration,
    stylist,
    sort_order: Math.min(200, (count ?? 0) + 1),
  });
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: "Créneau ajouté." };
}

export async function applyBeautyPlan(weddingId: string, depart: string, slots: BeautySlot[]): Promise<ActionState> {
  const supabase = await access(weddingId, true);
  if (!supabase) return { error: "Réservé aux mariés, à la coiffure et au maquillage." };
  const planned = planBackwards(depart, slots);
  const { error: planError } = await supabase.from("beauty_plans").upsert({ wedding_id: weddingId, depart_at: depart });
  if (planError) return { error: messageFromError(planError) };
  for (const slot of planned) {
    const { error } = await supabase.from("beauty_slots").update({ starts_at: slot.startsAt }).eq("id", slot.id).eq("wedding_id", weddingId);
    if (error) return { error: messageFromError(error) };
  }
  path(weddingId);
  const overlaps = findOverlaps(planned);
  return overlaps[0] ? { error: overlaps[0].message } : { success: "Horaires calculés." };
}

export async function removeBeautySlot(weddingId: string, id: string): Promise<ActionState> {
  const supabase = await access(weddingId, true);
  if (!supabase) return { error: "Réservé aux mariés, à la coiffure et au maquillage." };
  const { error } = await supabase.from("beauty_slots").delete().eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: "Retiré." };
}
