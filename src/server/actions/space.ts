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
  const team = String(formData.get("channel") ?? "") === "team";
  const filePath = String(formData.get("attachment_path") ?? "").trim();
  const fileName = String(formData.get("attachment_name") ?? "").trim();
  const fileMime = String(formData.get("attachment_mime") ?? "").trim();
  const raw = String(formData.get("body") ?? "");
  const parsed = validateMessage(raw.trim() || (filePath ? fileName || "Pièce jointe" : ""));
  if (!parsed.ok) return { error: parsed.error };
  if (!vendorUserId) return { error: "Choisissez un prestataire." };
  if (filePath && !filePath.startsWith(`${weddingId}/`)) return { error: "Pièce jointe refusée." };
  const { encodeMessageBody } = await import("@/lib/domain/message-codec");
  const body = encodeMessageBody({
    text: raw.trim(),
    team,
    file: filePath ? { path: filePath, name: fileName || "fichier", mime: fileMime || "application/octet-stream" } : null,
  });
  if (body.length > 2000) return { error: "Le message dépasse 2 000 caractères." };
  const supabase = await createClient();
  const inserted = await supabase
    .from("messages")
    .insert({
      wedding_id: weddingId,
      author_id: session.userId,
      vendor_user_id: vendorUserId,
      body,
    })
    .select("id")
    .maybeSingle();
  if (inserted.error) return { error: messageFromError(inserted.error) };
  const { data: members } = await supabase.from("wedding_members").select("user_id, member_role").eq("wedding_id", weddingId).neq("user_id", session.userId);
  const { notifyUser } = await import("@/server/notify");
  const { notificationEmails } = await import("@/lib/domain/notification-emails");
  const { notifyCoupleEvent } = await import("@/server/couple-notify");
  const { coupleMessageHref } = await import("@/lib/domain/couple-notify");
  const { data: wedding } = await supabase
    .from("weddings")
    .select("partner_one_name, partner_two_name")
    .eq("id", weddingId)
    .maybeSingle();
  const { coupleGreetingName } = await import("@/lib/domain/auth-confirm");
  const mail = notificationEmails.newMessage({
    firstName: coupleGreetingName(wedding?.partner_one_name, wedding?.partner_two_name),
    sender: session.profile.full_name || "Ringlink",
  });
  const eventKey = `${weddingId}:${inserted.data?.id ?? `${session.userId}:${Date.now()}`}`;
  const coupleHref = coupleMessageHref(weddingId, vendorUserId);
  for (const member of members ?? []) {
    if (member.member_role === "couple") continue;
    await notifyUser({
      userId: member.user_id,
      weddingId,
      eventType: "new_message",
      eventKey,
      body: mail.heading,
      href: coupleHref,
      email: { to: "", ...mail },
    });
  }
  await notifyCoupleEvent({
    supabase,
    weddingId,
    authorId: session.userId,
    eventType: "new_message",
    eventKey,
    mail,
    memberHref: coupleHref,
    memberIds: (members ?? []).filter((member) => member.member_role === "couple").map((member) => member.user_id),
    vendorUserId,
  });
  revalidatePath(`/mariage/${weddingId}/messages`);
  revalidatePath("/messages");
  return {};
}

export async function deleteDocument(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: document } = await supabase.from("documents").select("*").eq("id", id).maybeSingle();
  if (!document || document.wedding_id !== weddingId) return;
  const isOwner = document.uploaded_by === session.userId;
  if (!isOwner && session.profile.role !== "vendor") return;
  await supabase.storage.from("wedding-documents").remove([document.storage_path]);
  await supabase.from("documents").delete().eq("id", document.id);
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
