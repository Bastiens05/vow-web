"use server";

import { revalidatePath } from "next/cache";
import {
  CIRCLE_CONTACTS,
  circleContactIssue,
  parseCircleContacts,
  serializeCircleContacts,
  type CircleContact,
} from "@/lib/domain/circle";
import { factsFromJson, type ProfileFacts } from "@/lib/domain/profile";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { getWeddingSpace } from "@/server/data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function pending(message: string): boolean {
  return /schema cache|does not exist|could not find|PGRST202|42883/i.test(message);
}

export async function removeCircleVendor(weddingId: string, vendorUserId: string): Promise<ActionState> {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return { error: "Réservé aux mariés." };
  if (!UUID.test(vendorUserId)) return { error: "Prestataire introuvable." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_circle_vendor", { p_wedding: weddingId, p_vendor: vendorUserId });
  if (error) {
    const message = messageFromError(error);
    if (pending(message)) return { error: "Le retrait s'ouvrira après la mise à jour de la base. Les messages privés restent archivés." };
    return { error: message };
  }
  revalidatePath(`/mariage/${weddingId}/cercle`);
  revalidatePath(`/mariage/${weddingId}/equipe`);
  return { success: "Prestataire retiré du cercle. Il n'accède plus au Jour J ni aux infos partagées." };
}

export async function confirmCircleFacts(weddingId: string): Promise<ActionState> {
  const space = await getWeddingSpace(weddingId);
  if (space.role === "couple" || space.actingAsCouple) return { error: "Réservé au prestataire." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_circle_facts", { p_wedding: weddingId });
  if (error) {
    const message = messageFromError(error);
    if (pending(message)) return { error: "La confirmation s'ouvrira après la mise à jour de la base." };
    return { error: message };
  }
  revalidatePath(`/mariage/${weddingId}/cercle`);
  return { success: "Informations confirmées." };
}

async function coupleFacts(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  return { supabase, facts: factsFromJson(data?.facts) };
}

async function writeFacts(weddingId: string, supabase: Awaited<ReturnType<typeof createClient>>, facts: ProfileFacts): Promise<ActionState | null> {
  const { error } = await supabase.from("wedding_profile").upsert({
    wedding_id: weddingId,
    facts,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/cercle`);
  revalidatePath(`/mariage/${weddingId}/jour-j`);
  return null;
}

export async function addCircleContact(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const loaded = await coupleFacts(weddingId);
  if (!loaded) return { error: "Réservé aux mariés." };
  const name = String(formData.get("name") ?? "");
  const trade = String(formData.get("trade") ?? "");
  const phone = String(formData.get("phone") ?? "");
  const issue = circleContactIssue({ name, trade, phone });
  if (issue) return { error: issue };
  const contacts = parseCircleContacts(loaded.facts[CIRCLE_CONTACTS]);
  const next: CircleContact = {
    id: crypto.randomUUID(),
    name: name.trim(),
    trade: trade.trim(),
    phone: phone.trim(),
  };
  const facts = { ...loaded.facts, [CIRCLE_CONTACTS]: serializeCircleContacts([...contacts, next]) };
  const failed = await writeFacts(weddingId, loaded.supabase, facts);
  return failed ?? { success: "Contact ajouté au cercle. Pas de compte, pas d'espace." };
}

export async function removeCircleContact(weddingId: string, contactId: string): Promise<ActionState> {
  const loaded = await coupleFacts(weddingId);
  if (!loaded) return { error: "Réservé aux mariés." };
  const contacts = parseCircleContacts(loaded.facts[CIRCLE_CONTACTS]).filter((contact) => contact.id !== contactId);
  const facts = { ...loaded.facts, [CIRCLE_CONTACTS]: serializeCircleContacts(contacts) };
  const failed = await writeFacts(weddingId, loaded.supabase, facts);
  return failed ?? { success: "Contact retiré." };
}

export async function circleConfirmations(weddingId: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("circle_status", { p_wedding: weddingId });
  if (error || !Array.isArray(data)) return {};
  const confirmed: Record<string, string> = {};
  for (const row of data) {
    if (!row || typeof row !== "object") continue;
    const record = row as { user_id?: unknown; confirmed_at?: unknown };
    if (typeof record.user_id === "string" && typeof record.confirmed_at === "string") confirmed[record.user_id] = record.confirmed_at;
  }
  return confirmed;
}
