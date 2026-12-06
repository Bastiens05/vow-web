"use server";

import { revalidatePath } from "next/cache";
import { factsFromJson, missingQuestions } from "@/lib/domain/profile";
import { questionFields, questionTemplate } from "@/lib/domain/questions";
import { isVendorCategory } from "@/lib/domain/categories";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export async function applyQuestionTemplate(weddingId: string, formData: FormData): Promise<void> {
  if (String(formData.get("wedding_id") ?? "") !== weddingId) return;
  const session = await requireSession();
  if (!session.vendor || !isVendorCategory(session.vendor.category)) return;
  const supabase = await createClient();
  const { data: slice } = await supabase.rpc("my_profile_slice", { p_wedding: weddingId });
  const prompts = missingQuestions(questionTemplate(session.vendor.category), factsFromJson(slice))
    .filter((row) => !row.known)
    .map((row) => row.prompt);
  if (prompts.length === 0) return;
  const fields = questionFields(session.vendor.category).filter((field) => prompts.includes(field.prompt));
  const { data: created, error } = await supabase
    .from("questionnaires")
    .insert({
      wedding_id: weddingId,
      vendor_id: session.vendor.id,
      title: "Avant le mariage",
    })
    .select("id")
    .single();
  if (error || !created) return;
  const rows = fields.map((field, index) => ({
    questionnaire_id: created.id,
    prompt: field.prompt,
    sort_order: index + 1,
    field_type: field.field,
    choices: field.choices,
  }));
  const inserted = await supabase.from("questionnaire_items").insert(rows);
  if (inserted.error && /field_type|choices/i.test(inserted.error.message ?? "")) {
    await supabase.from("questionnaire_items").insert(
      rows.map((row) => ({
        questionnaire_id: row.questionnaire_id,
        prompt: row.prompt,
        sort_order: row.sort_order,
      })),
    );
  }
  revalidatePath(`/mariage/${weddingId}/questions`);
}

export async function sendQuestionnaire(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  await supabase.from("questionnaires").update({ status: "sent" }).eq("id", id).eq("status", "draft");
  revalidatePath(`/mariage/${weddingId}/questions`);
}

export async function saveAnswers(weddingId: string, questionnaireId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return { error: "Réservé aux mariés." };
  const send = String(formData.get("intent") ?? "") === "send";
  const supabase = await createClient();
  const { data: items, error: readError } = await supabase.from("questionnaire_items").select("id").eq("questionnaire_id", questionnaireId);
  if (readError) return { error: messageFromError(readError) };
  if (send) {
    const missing = (items ?? []).filter((item) => String(formData.get(item.id) ?? "").trim().length === 0);
    if ((items ?? []).length === 0 || missing.length > 0) {
      return { error: "Répondez à chaque question avant d'envoyer." };
    }
  }
  for (const item of items ?? []) {
    const body = String(formData.get(item.id) ?? "").trim().slice(0, 2000);
    const draft = await supabase.from("questionnaire_drafts").upsert({ item_id: item.id, wedding_id: weddingId, body });
    if (draft.error) {
      if (/questionnaire_drafts/i.test(draft.error.message ?? "") && /schema cache|does not exist|could not find/i.test(draft.error.message ?? "")) {
        return { error: "Le brouillon sera enregistré dès que la base aura été mise à jour." };
      }
      return { error: messageFromError(draft.error) };
    }
    if (send) {
      const { error } = await supabase.from("questionnaire_items").update({ answer: body }).eq("id", item.id);
      if (error) return { error: messageFromError(error) };
    }
  }
  if (send) {
    const { error } = await supabase.from("questionnaires").update({ status: "answered" }).eq("id", questionnaireId);
    if (error) return { error: messageFromError(error) };
  }
  revalidatePath(`/mariage/${weddingId}/questions`);
  return { success: send ? "Réponses envoyées." : "Brouillon enregistré." };
}

export async function addStop(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const label = String(formData.get("label") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const time = String(formData.get("starts_at") ?? "").trim();
  if (label.length < 2) return { error: "Donnez un nom au lieu." };
  if (address.length < 4) return { error: "Indiquez l'adresse." };
  const supabase = await createClient();
  const { count } = await supabase.from("wedding_stops").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId);
  const { error } = await supabase.from("wedding_stops").insert({
    wedding_id: weddingId,
    label,
    address,
    starts_at: time || null,
    sort_order: (count ?? 0) + 1,
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/carte`);
  return { success: "Lieu ajouté." };
}

export async function removeStop(weddingId: string, stopId: string): Promise<void> {
  const space = await getWeddingSpace(weddingId);
  if (!space.actingAsCouple) return;
  const supabase = await createClient();
  await supabase.from("wedding_stops").delete().eq("id", stopId).eq("wedding_id", weddingId);
  revalidatePath(`/mariage/${weddingId}/carte`);
}

export async function saveSharePrefs(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor) return { error: "Réservé aux prestataires." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("vendor_profiles")
    .update({
      share_phone: formData.get("share_phone") === "on",
      share_email: formData.get("share_email") === "on",
    })
    .eq("id", session.vendor.id);
  if (error) return { error: messageFromError(error) };
  revalidatePath("/reglages");
  revalidatePath("/mariage", "layout");
  return { success: "Visibilité enregistrée." };
}
