"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Json } from "@/lib/database.types";
import { isOfferedCategory } from "@/lib/domain/categories";
import { messageFromError } from "@/lib/errors";
import { generateInvitationToken } from "@/lib/domain/token";
import { normalizeEmail, validateWedding } from "@/lib/domain/validation";
import { publicLinkUrl } from "@/server/site-url";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { magicInvitationUrl, sendInvitationEmail } from "@/server/product-mail";
import { sessionAccess } from "@/server/access";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { serviceClient } from "@/server/service";
import { applyStorageRelocations } from "@/server/storage-relocate";

async function deliverInvitation(input: {
  email: string;
  role: "couple" | "vendor";
  token: string;
  title: string;
  inviterName: string;
}) {
  const fallback = `${publicLinkUrl()}/invitation/${input.token}`;
  const url = input.role === "couple"
    ? fallback
    : await magicInvitationUrl({ email: input.email, role: input.role, token: input.token, fallback });
  await sendInvitationEmail({
    to: input.email,
    title: input.title,
    url,
    role: input.role,
    inviterName: input.inviterName,
  });
}

function readRole(value: FormDataEntryValue | null): "vendor" | "couple" | null {
  if (value === "vendor" || value === "couple") return value;
  return null;
}

export async function createWedding(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (session.profile.role !== "vendor") {
    return { error: "Seuls les prestataires peuvent créer un mariage." };
  }
  const parsed = validateWedding({
    partnerOne: String(formData.get("partner_one") ?? ""),
    partnerOneLast: String(formData.get("partner_one_last") ?? ""),
    partnerTwo: String(formData.get("partner_two") ?? ""),
    partnerTwoLast: String(formData.get("partner_two_last") ?? ""),
    weddingDate: String(formData.get("wedding_date") ?? ""),
    venueName: String(formData.get("venue_name") ?? ""),
    venueCity: String(formData.get("venue_city") ?? ""),
  });
  if (!parsed.ok) return { error: parsed.error };
  const access = sessionAccess(session);
  if (access.weddingLimit !== null) {
    const existing = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
    if (existing.length >= access.weddingLimit) {
      return { error: "L'offre Gratuite comprend un seul mariage au total. Rien n'est supprimé." };
    }
  }
  const coupleEmail = normalizeEmail(String(formData.get("couple_email") ?? ""));
  if (coupleEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(coupleEmail)) {
    return { error: "Indiquez un e-mail valide pour le couple." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_wedding", {
    p_partner_one: parsed.value.partnerOne,
    p_partner_two: parsed.value.partnerTwo,
    p_wedding_date: parsed.value.weddingDate,
    p_venue_name: parsed.value.venueName,
    p_venue_city: parsed.value.venueCity,
    p_partner_one_last: parsed.value.partnerOneLast,
    p_partner_two_last: parsed.value.partnerTwoLast,
  });
  if (error || !data) return { error: messageFromError(error) };
  if (coupleEmail && coupleEmail !== session.profile.email.toLowerCase()) {
    const token = generateInvitationToken();
    await supabase.rpc("create_invitation", {
      p_wedding_id: data,
      p_email: coupleEmail,
      p_role: "couple",
      p_token: token,
    });
    const { data: wedding } = await supabase
      .from("weddings")
      .select("partner_one_name, partner_two_name")
      .eq("id", data)
      .maybeSingle();
    const title = wedding ? `${wedding.partner_one_name} & ${wedding.partner_two_name}` : "Votre mariage";
    await deliverInvitation({
      email: coupleEmail,
      role: "couple",
      token,
      title,
      inviterName: session.vendor?.business_name || session.profile.full_name,
    });
  }
  redirect(`/mariage/${data}`);
}

export async function createInvitation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const role = readRole(formData.get("role")) ?? "couple";
  const emails = [String(formData.get("email") ?? ""), String(formData.get("email_two") ?? "")]
    .map((value) => normalizeEmail(value))
    .filter(Boolean);
  if (emails.length === 0) return { error: "Indiquez au moins un e-mail." };
  if (emails.some((email) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
    return { error: "Indiquez un e-mail valide." };
  }
  if (emails.some((email) => email === session.profile.email.toLowerCase())) {
    return { error: "Vous ne pouvez pas vous inviter vous-même." };
  }
  const trade = String(formData.get("invitee_trade") ?? "").trim().slice(0, 40);
  if (trade && !isOfferedCategory(trade)) return { error: "Choisissez un métier de la liste." };
  const supabase = await createClient();
  const { data: wedding } = await supabase
    .from("weddings")
    .select("partner_one_name, partner_two_name")
    .eq("id", weddingId)
    .maybeSingle();
  const title = wedding ? `${wedding.partner_one_name} & ${wedding.partner_two_name}` : "Votre mariage";
  const sent: string[] = [];
  let firstUrl = "";
  let copied = false;
  for (const email of emails) {
    const { data, error } = await supabase.rpc("create_invitation", {
      p_wedding_id: weddingId,
      p_email: email,
      p_role: role,
      p_token: generateInvitationToken(),
      p_invitee_name: String(formData.get("invitee_name") ?? "").trim().slice(0, 120),
      p_invitee_trade: trade,
    });
    if (error) return { error: messageFromError(error) };
    const token = readToken(data);
    if (!token) return { error: "L'invitation n'a pas pu être créée." };
    await deliverInvitation({
      email,
      role,
      token,
      title,
      inviterName: session.vendor?.business_name || session.profile.full_name,
    });
    sent.push(email);
    if (!firstUrl) {
      firstUrl = `${publicLinkUrl()}/invitation/${token}`;
      copied = role === "couple";
    }
  }
  revalidatePath(`/mariage/${weddingId}`, "layout");
  revalidatePath("/espace");
  revalidatePath(`/mariage/${weddingId}/inviter`);
  const who = sent.join(" et ");
  return {
    success: copied
      ? `Invitation créée pour ${who}. Copiez le lien ci-dessous. L'e-mail part si l'envoi est configuré. ${firstUrl}`
      : `Invitation envoyée à ${who}. Le lien magique ouvre le mariage. Il reste aussi affiché ci-dessous. ${firstUrl}`,
  };
}

function readToken(value: Json | null): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const token = value.token;
  return typeof token === "string" ? token : null;
}

export async function revokeInvitation(formData: FormData) {
  await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("invitations").delete().eq("id", id).eq("wedding_id", weddingId).is("accepted_at", null);
  revalidatePath(`/mariage/${weddingId}`, "layout");
  revalidatePath("/espace");
  revalidatePath(`/mariage/${weddingId}/inviter`);
}

export async function resendInvitation(formData: FormData) {
  const session = await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  if (session.profile.role === "couple") {
    const cards = await supabase.rpc("couple_invitation_cards", { p_wedding: weddingId });
    const card = cards.data?.find((row) => row.id === id && row.invited_by === session.userId);
    if (card?.invite_source === "search" && !card.accepted_at) {
      const admin = serviceClient();
      if (!admin) return;
      const { data: stored } = await admin
        .from("invitations")
        .select("email, invited_role, accepted_at, invite_source, invited_by")
        .eq("id", id)
        .eq("wedding_id", weddingId)
        .maybeSingle();
      if (!stored || stored.accepted_at || stored.invite_source !== "search" || stored.invited_by !== session.userId) return;
      const { data: wedding } = await supabase
        .from("weddings")
        .select("partner_one_name, partner_two_name")
        .eq("id", weddingId)
        .maybeSingle();
      const title = wedding ? `${wedding.partner_one_name} & ${wedding.partner_two_name}` : "Votre mariage";
      await deliverInvitation({
        email: stored.email,
        role: stored.invited_role,
        token: card.token,
        title,
        inviterName: session.vendor?.business_name || session.profile.full_name,
      });
      revalidatePath(`/mariage/${weddingId}`, "layout");
      return;
    }
  }
  const { data } = await supabase
    .from("invitations")
    .select("id, email, invited_role, invitee_name, invitee_trade, accepted_at")
    .eq("id", id)
    .eq("wedding_id", weddingId)
    .maybeSingle();
  if (!data || data.accepted_at) return;
  const next = new FormData();
  next.set("wedding_id", weddingId);
  next.set("role", data.invited_role);
  next.set("email", data.email);
  next.set("invitee_name", data.invitee_name);
  next.set("invitee_trade", data.invitee_trade);
  await createInvitation({}, next);
}

export async function acceptInvitation(formData: FormData) {
  await requireSession();
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error || !data) {
    redirect(`/invitation/${token}?error=${encodeURIComponent(messageFromError(error))}`);
  }
  await applyStorageRelocations(supabase);
  revalidatePath("/nouveautes");
  redirect(`/mariage/${data}`);
}

export async function declineInvitation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_invitation", { p_token: token });
  if (error) return { error: "Le refus n'a pas abouti." };
  revalidatePath("/nouveautes");
  return { success: "Invitation refusée." };
}
