"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eurosToCents } from "@/lib/domain/money";
import { rsvpHealthFields } from "@/lib/domain/rsvp";
import { isTableShape } from "@/lib/domain/seating";
import { slugify } from "@/lib/domain/slug";
import { generateInvitationToken } from "@/lib/domain/token";
import { normalizeEmail } from "@/lib/domain/validation";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { deliverOutbox } from "@/server/product-mail";
import { sendEmail } from "@/server/mail";
import { requestSiteUrl } from "@/server/site-url";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export async function inviteTeammate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor || session.vendor.user_id !== session.userId) {
    return { error: "Seul le titulaire de l'activité peut inviter." };
  }
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Indiquez un e-mail valide." };
  const token = generateInvitationToken();
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_team_invites").insert({
    vendor_id: session.vendor.id,
    email,
    token,
  });
  if (error) return { error: messageFromError(error) };
  const url = `${await requestSiteUrl()}/equipe/${token}`;
  await sendEmail({
    to: email,
    subject: `Équipe · ${session.vendor.business_name}`,
    heading: session.vendor.business_name,
    body: "On vous ouvre l'activité. Les mariages sont visibles. La facturation reste au titulaire.",
    buttonLabel: "Rejoindre l'équipe",
    buttonUrl: url,
  });
  revalidatePath("/reglages");
  return { success: `Invitation prête. ${url}` };
}

export async function removeTeammate(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) redirect("/reglages");
  const userId = String(formData.get("user_id") ?? "");
  const supabase = await createClient();
  await supabase.from("vendor_members").delete().eq("vendor_id", session.vendor.id).eq("user_id", userId);
  revalidatePath("/reglages");
}

export async function acceptTeamInvite(formData: FormData) {
  await requireSession();
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_team_invite", { p_token: token });
  if (error) redirect(`/equipe/${token}?error=${encodeURIComponent(messageFromError(error))}`);
  redirect("/mariages");
}

export async function saveAvailability(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor || session.vendor.user_id !== session.userId) return { error: "Réservé au titulaire." };
  const weekday = Number(formData.get("weekday"));
  const start = String(formData.get("start_time") ?? "");
  const end = String(formData.get("end_time") ?? "");
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return { error: "Choisissez un jour." };
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end) || end <= start) {
    return { error: "L'heure de fin suit l'heure de début." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("availability_rules").insert({
    vendor_id: session.vendor.id,
    weekday,
    start_time: start,
    end_time: end,
  });
  if (error) return { error: "Ce créneau existe déjà." };
  revalidatePath("/reglages");
  return { success: "Créneau ajouté." };
}

export async function deleteAvailability(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) redirect("/reglages");
  const supabase = await createClient();
  await supabase.from("availability_rules").delete().eq("id", String(formData.get("id") ?? "")).eq("vendor_id", session.vendor.id);
  revalidatePath("/reglages");
}

export async function bookAppointment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("slug") ?? "");
  const name = String(formData.get("full_name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const starts = String(formData.get("starts_at") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const wedding = String(formData.get("wedding_id") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.rpc("book_appointment", {
    p_slug: slug,
    p_name: name,
    p_email: email,
    p_starts: starts,
    p_note: note,
    p_wedding: wedding || null,
  });
  if (error) return { error: messageFromError(error) };
  await deliverOutbox();
  return { success: "Rendez-vous confirmé. Un e-mail part si l'envoi est configuré." };
}

export async function cancelAppointment(formData: FormData) {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace/rendez-vous");
  const supabase = await createClient();
  await supabase.from("appointments").update({ status: "cancelled" }).eq("id", String(formData.get("id") ?? "")).eq("vendor_id", session.vendor.id);
  revalidatePath("/espace/rendez-vous");
}

export async function ensureRsvp(formData: FormData) {
  const session = await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await createClient();
  const { data: existing } = await supabase.from("rsvp_pages").select("token").eq("wedding_id", weddingId).maybeSingle();
  if (!existing) {
    await supabase.from("rsvp_pages").insert({ wedding_id: weddingId, token: generateInvitationToken() });
  }
  revalidatePath(`/mariage/${weddingId}/rsvp`);
  void session;
}

export async function submitRsvp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const consent = formData.get("health_consent") === "on";
  const health = rsvpHealthFields({
    consent,
    diet: String(formData.get("diet") ?? ""),
    allergies: String(formData.get("allergies") ?? ""),
  });
  const token = String(formData.get("token") ?? "");
  const name = String(formData.get("full_name") ?? "");
  const attending = formData.get("attending") === "yes";
  const call = supabase.rpc.bind(supabase) as unknown as (
    fn: "submit_rsvp",
    args: Record<string, string | boolean>,
  ) => Promise<{ error: { code?: string; message?: string } | null }>;
  const withConsent = await call("submit_rsvp", {
    p_token: token,
    p_name: name,
    p_attending: attending,
    p_diet: health.diet,
    p_allergens: health.allergies,
    p_consent: consent,
  });
  const message = withConsent.error?.message ?? "";
  const missing = withConsent.error?.code === "PGRST202" || /could not find the function|schema cache/i.test(message);
  const { error } = missing
    ? await supabase.rpc("submit_rsvp", {
        p_token: token,
        p_name: name,
        p_attending: attending,
        p_diet: health.storedDiet,
      })
    : withConsent;
  if (error?.message) return { error: messageFromError({ message: error.message }) };
  if (error) return { error: "La réponse n'a pas pu être enregistrée." };
  return { success: "Réponse enregistrée. Merci." };
}

async function coupleTables(weddingId: string) {
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return null;
  return createClient();
}

export async function addTable(formData: FormData) {
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await coupleTables(weddingId);
  if (!supabase) redirect(`/mariage/${weddingId}/tables`);
  const name = String(formData.get("name") ?? "").trim().slice(0, 40);
  const shapeValue = String(formData.get("shape") ?? "round");
  const capacity = Number(formData.get("capacity") ?? 8);
  if (name.length < 1 || !Number.isInteger(capacity) || capacity < 1 || capacity > 30) redirect(`/mariage/${weddingId}/tables`);
  const shape = isTableShape(shapeValue) ? shapeValue : "round";
  const { count } = await supabase.from("seating_tables").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId);
  const { error } = await supabase.from("seating_tables").insert({
    wedding_id: weddingId,
    name,
    capacity,
    shape,
    sort_order: Math.min(200, count ?? 0),
  });
  if (error && /shape/i.test(error.message)) {
    await supabase.from("seating_tables").insert({ wedding_id: weddingId, name, capacity, sort_order: Math.min(200, count ?? 0) });
  }
  revalidatePath(`/mariage/${weddingId}/tables`);
}

export async function updateTable(formData: FormData) {
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await coupleTables(weddingId);
  if (!supabase) redirect(`/mariage/${weddingId}/tables`);
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 40);
  const shapeValue = String(formData.get("shape") ?? "round");
  const capacity = Number(formData.get("capacity") ?? 8);
  if (name.length < 1 || !Number.isInteger(capacity) || capacity < 1 || capacity > 30) redirect(`/mariage/${weddingId}/tables`);
  const shape = isTableShape(shapeValue) ? shapeValue : "round";
  await supabase.from("seating_tables").update({ name, capacity, shape }).eq("id", id).eq("wedding_id", weddingId);
  revalidatePath(`/mariage/${weddingId}/tables`);
}

export async function removeTable(formData: FormData) {
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await coupleTables(weddingId);
  if (!supabase) redirect(`/mariage/${weddingId}/tables`);
  const id = String(formData.get("id") ?? "");
  await supabase.from("seating_tables").delete().eq("id", id).eq("wedding_id", weddingId);
  revalidatePath(`/mariage/${weddingId}/tables`);
}

export async function assignSeat(formData: FormData): Promise<ActionState> {
  const weddingId = String(formData.get("wedding_id") ?? "");
  const supabase = await coupleTables(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const guestId = String(formData.get("guest_id") ?? "");
  const tableId = String(formData.get("table_id") ?? "");
  const { data: guest } = await supabase.from("guests").select("id").eq("id", guestId).eq("wedding_id", weddingId).maybeSingle();
  if (!guest) return { error: "Invité introuvable." };
  if (!tableId) {
    const { error } = await supabase.from("seating_assignments").delete().eq("guest_id", guestId);
    if (error) return { error: messageFromError(error) };
    revalidatePath(`/mariage/${weddingId}/tables`);
    return { success: "Invité retiré." };
  }
  const { data: table } = await supabase.from("seating_tables").select("id, capacity").eq("id", tableId).eq("wedding_id", weddingId).maybeSingle();
  if (!table) return { error: "Table introuvable." };
  const [{ count }, current] = await Promise.all([
    supabase.from("seating_assignments").select("guest_id", { count: "exact", head: true }).eq("table_id", tableId),
    supabase.from("seating_assignments").select("table_id").eq("guest_id", guestId).maybeSingle(),
  ]);
  const alreadyThere = current.data?.table_id === tableId;
  if (!alreadyThere && (count ?? 0) >= table.capacity) return { error: "Cette table est pleine." };
  const { error } = await supabase.from("seating_assignments").upsert({ guest_id: guestId, table_id: tableId });
  if (error) return { error: messageFromError(error) };
  revalidatePath(`/mariage/${weddingId}/tables`);
  return { success: "Placé." };
}

export async function saveBudget(formData: FormData) {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const total = eurosToCents(String(formData.get("total") ?? ""));
  const label = String(formData.get("label") ?? "").trim();
  const line = eurosToCents(String(formData.get("amount") ?? ""));
  if (total === null) redirect(`/mariage/${weddingId}/budget`);
  const supabase = await createClient();
  await supabase.from("wedding_budgets").upsert({ wedding_id: weddingId, total_cents: total });
  if (label && line !== null) {
    await supabase.from("budget_lines").insert({ wedding_id: weddingId, label, amount_cents: line });
  }
  revalidatePath(`/mariage/${weddingId}/budget`);
}

export async function saveSite(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const requested = slugify(String(formData.get("slug") ?? ""));
  const slug = requested.length >= 3 ? requested : `mariage-${weddingId.slice(0, 6)}`;
  const supabase = await createClient();
  const { error } = await supabase.from("wedding_sites").upsert({
    wedding_id: weddingId,
    slug,
    place: String(formData.get("place") ?? "").trim(),
    programme: String(formData.get("programme") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
    published: formData.get("published") === "on",
  });
  if (error) return { error: "Ce lien est déjà pris. Choisissez-en un autre." };
  revalidatePath(`/mariage/${weddingId}/site`);
  revalidatePath(`/m/${slug}`);
  return { success: formData.get("published") === "on" ? "Page publiée." : "Brouillon enregistré." };
}

export async function rotateCalendar() {
  const session = await requireSession();
  const supabase = await createClient();
  await supabase.rpc("rotate_calendar_feed");
  revalidatePath("/reglages");
  void session;
}
