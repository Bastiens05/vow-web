"use server";

import { revalidatePath } from "next/cache";
import { coordinatesOk, isPlaceKind, type PlaceKind } from "@/lib/domain/places";
import { geocodeAddress } from "@/server/geocode";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export type WeddingPlace = {
  id: string;
  kind: PlaceKind;
  label: string;
  latitude: number;
  longitude: number;
};

const PENDING = "Les lieux seront enregistrés dès que la base aura été mise à jour.";

function path(weddingId: string) {
  return `/mariage/${weddingId}/carte`;
}

function missing(error: { code?: string; message?: string }): boolean {
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (/wedding_places/i.test(message) && /schema cache|does not exist|could not find/i.test(message))
  );
}

export async function listWeddingPlaces(weddingId: string): Promise<{ places: WeddingPlace[]; pending: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wedding_places")
    .select("id, kind, label, latitude, longitude, sort_order")
    .eq("wedding_id", weddingId)
    .order("sort_order")
    .order("created_at");
  if (error) return { places: [], pending: missing(error) };
  const places: WeddingPlace[] = [];
  for (const row of data ?? []) {
    if (!isPlaceKind(row.kind) || !coordinatesOk(row.latitude, row.longitude)) continue;
    places.push({
      id: row.id,
      kind: row.kind,
      label: row.label,
      latitude: row.latitude,
      longitude: row.longitude,
    });
  }
  return { places, pending: false };
}

async function coupleOnly(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  return space.role === "couple" ? space : null;
}

export async function saveWeddingPlace(_prev: ActionState, formData: FormData): Promise<ActionState & { placeId?: string }> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const label = String(formData.get("label") ?? "").trim().slice(0, 200);
  if (!/^[0-9a-f-]{36}$/i.test(weddingId)) return { error: "Mariage introuvable." };
  if (!(await coupleOnly(weddingId))) return { error: "Réservé aux mariés." };
  if (!isPlaceKind(kind)) return { error: "Choisissez un type de lieu." };
  if (label.length < 2) return { error: "Choisissez une adresse." };
  let latitude = Number(formData.get("latitude"));
  let longitude = Number(formData.get("longitude"));
  if (!coordinatesOk(latitude, longitude)) {
    const point = await geocodeAddress(label);
    if (!point) return { error: "Cette adresse n'a pas été trouvée." };
    latitude = point.latitude;
    longitude = point.longitude;
  }
  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("wedding_places")
    .select("id, kind")
    .eq("wedding_id", weddingId);
  if (readError) return { error: missing(readError) ? PENDING : "Les lieux sont indisponibles." };
  const rows = existing ?? [];
  if (rows.length >= 12 && !(kind === "ceremony" || kind === "reception")) {
    return { error: "Douze lieux suffisent." };
  }
  const same = rows.find((row) => row.kind === kind && (kind === "ceremony" || kind === "reception"));
  if (same) {
    const { error } = await supabase
      .from("wedding_places")
      .update({ label, latitude, longitude })
      .eq("id", same.id)
      .eq("wedding_id", weddingId);
    if (error) return { error: missing(error) ? PENDING : "Les lieux sont indisponibles." };
    revalidatePath(path(weddingId));
    return { success: "Lieu enregistré.", placeId: same.id };
  }
  const { data, error } = await supabase
    .from("wedding_places")
    .insert({
      wedding_id: weddingId,
      kind,
      label,
      latitude,
      longitude,
      sort_order: rows.length,
    })
    .select("id")
    .single();
  if (error || !data) return { error: error && missing(error) ? PENDING : "Les lieux sont indisponibles." };
  revalidatePath(path(weddingId));
  return { success: "Lieu enregistré.", placeId: data.id };
}

export async function removeWeddingPlace(formData: FormData): Promise<void> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(weddingId) || !/^[0-9a-f-]{36}$/i.test(id)) return;
  if (!(await coupleOnly(weddingId))) return;
  const supabase = await createClient();
  await supabase.from("wedding_places").delete().eq("id", id).eq("wedding_id", weddingId);
  revalidatePath(path(weddingId));
}
