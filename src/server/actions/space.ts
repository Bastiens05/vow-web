"use server";

import { revalidatePath } from "next/cache";
import { messageFromError } from "@/lib/errors";
import { validateComment, validateMessage, validateTimelineSlot } from "@/lib/domain/validation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

export async function sendMessage(
  weddingId: string,
  vendorUserId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = validateMessage(String(formData.get("body") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  if (!vendorUserId) return { error: "Choisissez un prestataire." };
  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({
    wedding_id: weddingId,
    author_id: session.userId,
    vendor_user_id: vendorUserId,
    body: parsed.value,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/messages`);
  return {};
}

export async function broadcastVendorUpdate(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const parsed = validateMessage(String(formData.get("body") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  const supabase = await createClient();
  const { data: members } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", weddingId)
    .eq("member_role", "vendor");
  const ids = (members ?? []).map((member) => member.user_id);
  if (ids.length === 0) return { error: "Aucun prestataire à prévenir." };
  const { error } = await supabase.from("messages").insert(
    ids.map((vendorUserId) => ({
      wedding_id: weddingId,
      author_id: session.userId,
      vendor_user_id: vendorUserId,
      body: parsed.value,
    })),
  );
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/jour-j`);
  revalidatePath(`/mariage/${weddingId}/messages`);
  return { success: "Mise à jour envoyée à vos prestataires." };
}

export async function sendCircleNote(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const parsed = validateMessage(String(formData.get("body") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({
    wedding_id: weddingId,
    author_id: session.userId,
    vendor_user_id: null,
    body: parsed.value,
  });
  if (error) {
    const message = messageFromError(error);
    if (/row-level|policy|permission|42501/i.test(message)) {
      return { error: "Le fil Équipe du mariage s'ouvrira après la mise à jour de la base." };
    }
    return { error: message };
  }
  revalidatePath(`/mariage/${weddingId}/cercle`);
  return { success: "Message envoyé au cercle." };
}

export async function deleteDocument(formData: FormData): Promise<{ error?: string }> {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: document } = await supabase.from("documents").select("*").eq("id", id).maybeSingle();
  if (!document || document.wedding_id !== weddingId) return { error: "Document introuvable." };
  const isOwner = document.uploaded_by === session.userId;
  const couple = session.profile.role === "couple";
  if (!isOwner && !couple) return { error: "Vous ne pouvez pas retirer ce document." };
  const removed = await supabase.storage.from("wedding-documents").remove([document.storage_path]);
  if (removed.error) return { error: messageFromError(removed.error) };
  const deleted = await supabase.from("documents").delete().eq("id", document.id);
  if (deleted.error) return { error: messageFromError(deleted.error) };
  revalidatePath(`/mariage/${weddingId}/documents`);
  return {};
}

export async function shareDocument(formData: FormData) {
  const session = await requireSession();
  if (session.profile.role !== "couple") return;
  const documentId = String(formData.get("document_id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const vendorUserId = String(formData.get("vendor_user_id") ?? "");
  const supabase = await createClient();
  const shares = supabase.from("document_shares" as never) as unknown as {
    insert: (row: { document_id: string; vendor_user_id: string; shared_by: string }) => Promise<{ error: { message: string } | null }>;
  };
  const { error } = await shares.insert({
    document_id: documentId,
    vendor_user_id: vendorUserId,
    shared_by: session.userId,
  });
  if (error && !/duplicate|unique/i.test(error.message)) return;
  revalidatePath(`/mariage/${weddingId}/documents`);
}

export async function addTimelineSlot(
  weddingId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = validateTimelineSlot({
    title: String(formData.get("title") ?? ""),
    startsAt: String(formData.get("starts_at") ?? ""),
    place: String(formData.get("place") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.ok) return { error: parsed.error };
  const supabase = await createClient();
  const { error } = await supabase.from("timeline_slots").insert({
    wedding_id: weddingId,
    title: parsed.value.title,
    starts_at: parsed.value.startsAt,
    place: parsed.value.place,
    notes: parsed.value.notes,
    created_by: session.userId,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/deroulement`);
  revalidatePath(`/mariage/${weddingId}/jour`);
  return { success: "Moment ajouté." };
}

export async function updateTimelineSlot(
  weddingId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const parsed = validateTimelineSlot({
    title: String(formData.get("title") ?? ""),
    startsAt: String(formData.get("starts_at") ?? ""),
    place: String(formData.get("place") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.ok) return { error: parsed.error };
  const supabase = await createClient();
  const { error } = await supabase
    .from("timeline_slots")
    .update({
      title: parsed.value.title,
      starts_at: parsed.value.startsAt,
      place: parsed.value.place,
      notes: parsed.value.notes,
    })
    .eq("id", id)
    .eq("wedding_id", weddingId);
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/deroulement`);
  revalidatePath(`/mariage/${weddingId}/jour`);
  return { success: "Moment mis à jour." };
}

export async function deleteTimelineSlot(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  await supabase.from("timeline_slots").delete().eq("id", id).eq("wedding_id", weddingId);
  revalidatePath(`/mariage/${weddingId}/deroulement`);
  revalidatePath(`/mariage/${weddingId}/jour`);
}

export async function addTimelineComment(
  weddingId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const slotId = String(formData.get("slot_id") ?? "");
  const parsed = validateComment(String(formData.get("body") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  const supabase = await createClient();
  const { error } = await supabase.from("timeline_comments").insert({
    slot_id: slotId,
    author_id: session.userId,
    body: parsed.value,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/deroulement`);
  return {};
}
