"use server";

import { revalidatePath } from "next/cache";
import { isBubbleStatus } from "@/lib/domain/bubble";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

const KINDS = new Set(["quote", "contract", "invoice", "image", "other"]);

async function bubbleAccess(weddingId: string, vendorUserId: string) {
  const space = await getWeddingSpace(weddingId);
  const couple = space.role === "couple" || space.actingAsCouple;
  if (!couple && space.session.userId !== vendorUserId) return null;
  return createClient();
}

function refresh(weddingId: string) {
  revalidatePath(`/mariage/${weddingId}/bulle`);
  revalidatePath(`/mariage/${weddingId}/bulles`);
}

export async function recordBubbleDocument(
  weddingId: string,
  vendorUserId: string,
  input: { kind: string; title: string; fileName: string; storagePath: string; amountCents: number | null },
): Promise<ActionState> {
  const supabase = await bubbleAccess(weddingId, vendorUserId);
  if (!supabase) return { error: "Réservé au couple et à ce prestataire." };
  const title = input.title.trim().slice(0, 120);
  if (title.length < 1 || !KINDS.has(input.kind)) return { error: "Indiquez le document." };
  if (!input.storagePath.startsWith(`${weddingId}/${vendorUserId}/`)) return { error: "Fichier invalide." };
  const { error } = await supabase.from("bubble_documents").insert({
    wedding_id: weddingId,
    vendor_user_id: vendorUserId,
    kind: input.kind,
    title,
    file_name: input.fileName.slice(0, 180),
    storage_path: input.storagePath.slice(0, 400),
    amount_cents: input.amountCents,
    status: "to_sign",
  });
  if (error) {
    if (/bubble_documents/i.test(error.message) && /schema cache|does not exist|could not find/i.test(error.message)) {
      return { error: "Le coffre sera ouvert dès que la base aura été mise à jour." };
    }
    return { error: messageFromError(error) };
  }
  refresh(weddingId);
  return { success: "Document ajouté." };
}

export async function setBubbleStatus(weddingId: string, vendorUserId: string, id: string, status: string): Promise<ActionState> {
  const supabase = await bubbleAccess(weddingId, vendorUserId);
  if (!supabase) return { error: "Réservé au couple et à ce prestataire." };
  if (!isBubbleStatus(status)) return { error: "Statut inconnu." };
  const { error } = await supabase.from("bubble_documents").update({ status }).eq("id", id).eq("wedding_id", weddingId).eq("vendor_user_id", vendorUserId);
  if (error) return { error: messageFromError(error) };
  refresh(weddingId);
  return { success: "Statut enregistré." };
}

export async function removeBubbleDocument(weddingId: string, vendorUserId: string, id: string, storagePath: string): Promise<ActionState> {
  const supabase = await bubbleAccess(weddingId, vendorUserId);
  if (!supabase) return { error: "Réservé au couple et à ce prestataire." };
  const removed = await supabase.storage.from("vendor-bubbles").remove([storagePath]);
  if (removed.error) return { error: "Le fichier n'a pas pu être retiré." };
  const { error } = await supabase.from("bubble_documents").delete().eq("id", id).eq("wedding_id", weddingId).eq("vendor_user_id", vendorUserId);
  if (error) return { error: messageFromError(error) };
  refresh(weddingId);
  return { success: "Document retiré." };
}
