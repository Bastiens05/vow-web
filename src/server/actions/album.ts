"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export async function validateAlbumSelection(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple && space.role !== "couple") return { error: "Réservé aux mariés." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("validate_album_selection" as never, { p_wedding: weddingId } as never);
  if (error) return { error: "La validation n'a pas abouti." };
  revalidatePath(`/mariage/${weddingId}/selection`);
  revalidatePath(`/mariage/${weddingId}/galerie`);
  return { success: "Sélection validée." };
}

export async function setAlbumFavoriteLimit(weddingId: string, limit: number) {
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || space.session.vendor?.category !== "photographer") return { error: "Réservé au photographe." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_album_favorite_limit" as never, { p_wedding: weddingId, p_limit: limit } as never);
  if (error) return { error: "La limite n'a pas pu être enregistrée." };
  revalidatePath(`/mariage/${weddingId}/galerie`);
  revalidatePath(`/mariage/${weddingId}/selection`);
  return { success: "Limite enregistrée." };
}
