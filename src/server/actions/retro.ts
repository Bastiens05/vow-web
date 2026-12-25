"use server";

import { revalidatePath } from "next/cache";
import { retroDrafts, templateDueUpdates } from "@/lib/domain/retro";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export type RetroTask = {
  id: string;
  title: string;
  dueOn: string;
  done: boolean;
  sourceKey: string | null;
};

const PENDING = "Le rétroplanning sera enregistré dès que la base aura été mise à jour.";

function path(weddingId: string) {
  return `/mariage/${weddingId}/retroplanning`;
}

function missing(error: { code?: string; message?: string }): boolean {
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (/wedding_tasks/i.test(message) && /schema cache|does not exist|could not find/i.test(message))
  );
}

function cleanTitle(value: string): string | null {
  const title = value.trim().replace(/\s+/g, " ").slice(0, 160);
  return title.length >= 2 ? title : null;
}

function cleanDate(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

async function coupleOnly(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  return space.role === "couple" ? space : null;
}

export async function loadRetroplanning(
  weddingId: string,
  weddingDate: string,
  trades: readonly string[],
): Promise<{ tasks: RetroTask[]; pending: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wedding_tasks")
    .select("id, title, due_on, done, source_key, removed")
    .eq("wedding_id", weddingId)
    .order("due_on");
  if (error) return { tasks: [], pending: missing(error) };
  let rows = data ?? [];
  const drafts = retroDrafts(weddingDate, trades);
  if (await coupleOnly(weddingId)) {
    const updates = templateDueUpdates(
      rows.map((row) => ({ id: row.id, sourceKey: row.source_key, dueOn: row.due_on, done: row.done })),
      drafts,
    );
    if (updates.length > 0) {
      await Promise.all(updates.map((update) => supabase.from("wedding_tasks").update({ due_on: update.dueOn }).eq("id", update.id).eq("wedding_id", weddingId)));
      for (const update of updates) {
        const row = rows.find((item) => item.id === update.id);
        if (row) row.due_on = update.dueOn;
      }
    }
  }
  const known = new Set(rows.map((row) => row.source_key).filter((key): key is string => Boolean(key)));
  const fresh = drafts.filter((draft) => !known.has(draft.key));
  if (fresh.length > 0 && (await coupleOnly(weddingId))) {
    await supabase.from("wedding_tasks").insert(
      fresh.map((draft) => ({
        wedding_id: weddingId,
        title: draft.title,
        due_on: draft.dueOn,
        source_key: draft.key,
      })),
    );
    const again = await supabase
      .from("wedding_tasks")
      .select("id, title, due_on, done, source_key, removed")
      .eq("wedding_id", weddingId)
      .order("due_on");
    if (!again.error && again.data) rows = again.data;
  }
  return {
    pending: false,
    tasks: rows
      .filter((row) => !row.removed)
      .map((row) => ({
        id: row.id,
        title: row.title,
        dueOn: row.due_on,
        done: row.done,
        sourceKey: row.source_key,
      })),
  };
}

export async function addRetroTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const title = cleanTitle(String(formData.get("title") ?? ""));
  const dueOn = cleanDate(String(formData.get("due_on") ?? ""));
  if (!/^[0-9a-f-]{36}$/i.test(weddingId)) return { error: "Mariage introuvable." };
  if (!(await coupleOnly(weddingId))) return { error: "Réservé aux mariés." };
  if (!title) return { error: "Indiquez la tâche." };
  if (!dueOn) return { error: "Indiquez une date." };
  const supabase = await createClient();
  const { error } = await supabase.from("wedding_tasks").insert({ wedding_id: weddingId, title, due_on: dueOn });
  if (error) return { error: missing(error) ? PENDING : "Le rétroplanning est indisponible." };
  revalidatePath(path(weddingId));
  return { success: "Tâche ajoutée." };
}

export async function updateRetroTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const title = cleanTitle(String(formData.get("title") ?? ""));
  const dueOn = cleanDate(String(formData.get("due_on") ?? ""));
  if (!(await coupleOnly(weddingId))) return { error: "Réservé aux mariés." };
  if (!title) return { error: "Indiquez la tâche." };
  if (!dueOn) return { error: "Indiquez une date." };
  const supabase = await createClient();
  const { error } = await supabase.from("wedding_tasks").update({ title, due_on: dueOn }).eq("id", id).eq("wedding_id", weddingId);
  if (error) return { error: missing(error) ? PENDING : "Le rétroplanning est indisponible." };
  revalidatePath(path(weddingId));
  return { success: "Tâche modifiée." };
}

export async function toggleRetroTask(formData: FormData): Promise<void> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const done = String(formData.get("done") ?? "") === "true";
  if (!(await coupleOnly(weddingId))) return;
  const supabase = await createClient();
  await supabase.from("wedding_tasks").update({ done: !done }).eq("id", id).eq("wedding_id", weddingId);
  revalidatePath(path(weddingId));
}

export async function removeRetroTask(formData: FormData): Promise<void> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const sourced = String(formData.get("sourced") ?? "") === "true";
  if (!(await coupleOnly(weddingId))) return;
  const supabase = await createClient();
  if (sourced) {
    await supabase.from("wedding_tasks").update({ removed: true }).eq("id", id).eq("wedding_id", weddingId);
  } else {
    await supabase.from("wedding_tasks").delete().eq("id", id).eq("wedding_id", weddingId);
  }
  revalidatePath(path(weddingId));
}
