"use server";

import { revalidatePath } from "next/cache";
import { DEFAULT_MOMENTS, familyGroups, moveOrder } from "@/lib/domain/shotlist";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

async function editor(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  const couple = space.role === "couple" || space.actingAsCouple;
  const category = space.session.vendor?.category;
  if (!couple && category !== "photographer" && category !== "videographer") return null;
  return createClient();
}

function path(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/prises`);
}

export async function prefillShots(weddingId: string): Promise<ActionState> {
  const supabase = await editor(weddingId);
  if (!supabase) return { error: "Réservé au couple, au photographe et au vidéaste." };
  const names = await supabase.rpc("shot_guest_names", { p_wedding: weddingId });
  const guestNames = names.error ? [] : (names.data ?? []).map((row) => row.full_name);
  const existing = await supabase.from("shot_items").select("id, title, sort_order").eq("wedding_id", weddingId).order("sort_order");
  if (existing.error && /shot_items/i.test(existing.error.message ?? "") && /schema cache|does not exist|could not find/i.test(existing.error.message ?? "")) {
    return { error: "La liste sera enregistrée dès que la base aura été mise à jour." };
  }
  const titles = new Set((existing.data ?? []).map((row) => row.title));
  let order = (existing.data ?? []).reduce((max, row) => Math.max(max, row.sort_order), 0);
  const rows: { wedding_id: string; kind: "group" | "moment"; title: string; people: string; sort_order: number }[] = [];
  for (const group of familyGroups(guestNames)) {
    if (titles.has(group.title)) continue;
    order += 1;
    rows.push({ wedding_id: weddingId, kind: "group", title: group.title, people: group.people, sort_order: order });
  }
  for (const moment of DEFAULT_MOMENTS) {
    if (titles.has(moment)) continue;
    order += 1;
    rows.push({ wedding_id: weddingId, kind: "moment", title: moment, people: "", sort_order: order });
  }
  if (rows.length > 0) {
    const { error } = await supabase.from("shot_items").insert(rows);
    if (error) return { error: messageFromError(error) };
  }
  path(weddingId);
  return { success: rows.length > 0 ? "Liste préparée." : "La liste est déjà à jour." };
}

export async function addShot(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await editor(weddingId);
  if (!supabase) return { error: "Réservé au couple, au photographe et au vidéaste." };
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const kind = String(formData.get("kind") ?? "") === "group" ? "group" : "moment";
  if (title.length < 1) return { error: "Donnez un titre." };
  const { count } = await supabase.from("shot_items").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId);
  const { error } = await supabase.from("shot_items").insert({
    wedding_id: weddingId,
    kind,
    title,
    people: String(formData.get("people") ?? "").trim().slice(0, 500),
    sort_order: Math.min(500, (count ?? 0) + 1),
  });
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: "Ajouté." };
}

export async function moveShot(weddingId: string, id: string, direction: -1 | 1): Promise<ActionState> {
  const supabase = await editor(weddingId);
  if (!supabase) return { error: "Réservé au couple, au photographe et au vidéaste." };
  const { data, error } = await supabase.from("shot_items").select("id, sort_order").eq("wedding_id", weddingId).order("sort_order");
  if (error || !data) return { error: "La liste est indisponible." };
  const ordered = moveOrder(data.map((row) => row.id), id, direction);
  for (let index = 0; index < ordered.length; index += 1) {
    if (ordered[index] === data[index]?.id) continue;
    const { error: updateError } = await supabase.from("shot_items").update({ sort_order: index + 1 }).eq("id", ordered[index] ?? "").eq("wedding_id", weddingId);
    if (updateError) return { error: messageFromError(updateError) };
  }
  path(weddingId);
  return { success: "Ordre enregistré." };
}

export async function toggleShot(weddingId: string, id: string, done: boolean): Promise<ActionState> {
  const supabase = await editor(weddingId);
  if (!supabase) return { error: "Réservé au couple, au photographe et au vidéaste." };
  const { error } = await supabase.from("shot_items").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: done ? "Fait." : "À refaire." };
}

export async function removeShot(weddingId: string, id: string): Promise<ActionState> {
  const supabase = await editor(weddingId);
  if (!supabase) return { error: "Réservé au couple, au photographe et au vidéaste." };
  const { error } = await supabase.from("shot_items").delete().eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: messageFromError(error) };
  path(weddingId);
  return { success: "Retiré." };
}
