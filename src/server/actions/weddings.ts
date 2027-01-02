"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import type { Json } from "@/lib/database.types";
import { messageFromError } from "@/lib/errors";
import { PLAN_LIMITS } from "@/lib/domain/plans";
import { generateInvitationToken } from "@/lib/domain/token";
import { normalizeEmail, validateWedding } from "@/lib/domain/validation";
import { requestSiteUrl } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { magicInvitationUrl, sendInvitationEmail } from "@/server/product-mail";
import { requireSession } from "@/server/session";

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
  const coupleEmail = normalizeEmail(String(formData.get("couple_email") ?? ""));
  if (coupleEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(coupleEmail)) {
    return { error: "Indiquez un e-mail valide pour le couple." };
  }

  const supabase = await createClient();
  const plan = session.billing?.plan;
  const paid = plan === "essentiel" || plan === "pro" || plan === "studio";
  if (!paid && session.billing?.status !== "trialing") {
    const { count } = await supabase.from("weddings").select("id", { count: "exact", head: true }).eq("created_by", session.userId);
    if ((count ?? 0) >= PLAN_LIMITS.gratuit.weddingsTotal) return { error: "L'offre Gratuite comprend 1 mariage au total." };
  }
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
    const partnerOne = wedding?.partner_one_name ?? parsed.value.partnerOne;
    const partnerTwo = wedding?.partner_two_name ?? parsed.value.partnerTwo;
    const title = partnerOne && partnerTwo ? `${partnerOne} & ${partnerTwo}` : "Votre mariage";
    const fallback = `${await requestSiteUrl()}/invitation/${token}`;
    const url = await magicInvitationUrl({ email: coupleEmail, role: "couple", token, fallback });
    const { recordInvitationMail } = await import("@/server/couple-notify");
    const recorded = await recordInvitationMail({
      email: coupleEmail,
      title,
      url,
      role: "couple",
      weddingId: data,
      token,
      vendorUserId: session.userId,
      partnerOne,
      partnerTwo,
    });
    if (!recorded) await sendInvitationEmail({ to: coupleEmail, title, partnerOne, partnerTwo, url, role: "couple" });
  }
  redirect(`/mariage/${data}`, RedirectType.replace);
}

export async function createInvitation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  const weddingId = String(formData.get("wedding_id") ?? "");
  const role = readRole(formData.get("role")) ?? "couple";
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Indiquez un e-mail valide." };
  }
  if (email === session.profile.email.toLowerCase()) {
    return { error: "Vous ne pouvez pas vous inviter vous-même." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_invitation", {
    p_wedding_id: weddingId,
    p_email: email,
    p_role: role,
    p_token: generateInvitationToken(),
    p_invitee_name: String(formData.get("invitee_name") ?? "").trim().slice(0, 120),
    p_invitee_trade: String(formData.get("invitee_trade") ?? "").trim().slice(0, 40),
  });
  if (error) return { error: messageFromError(error) };
  const token = readToken(data);
  if (!token) return { error: "L'invitation n'a pas pu être créée." };
  const { data: wedding } = await supabase
    .from("weddings")
    .select("partner_one_name, partner_two_name")
    .eq("id", weddingId)
    .maybeSingle();
  const partnerOne = wedding?.partner_one_name ?? "";
  const partnerTwo = wedding?.partner_two_name ?? "";
  const title = partnerOne && partnerTwo ? `${partnerOne} & ${partnerTwo}` : "Votre mariage";
  const fallback = `${await requestSiteUrl()}/invitation/${token}`;
  const url = await magicInvitationUrl({ email, role, token, fallback });
  const { recordInvitationMail } = await import("@/server/couple-notify");
  const recorded = await recordInvitationMail({
    email,
    title,
    url,
    role,
    weddingId,
    token,
    vendorUserId: session.userId,
    partnerOne,
    partnerTwo,
  });
  if (!recorded) await sendInvitationEmail({ to: email, title, partnerOne, partnerTwo, url, role });
  revalidatePath(`/mariage/${weddingId}`, "layout");
  revalidatePath("/espace");
  revalidatePath(`/mariage/${weddingId}/inviter`);
  return {
    success:
      url === fallback
        ? `Invitation créée pour ${email}. Copiez le lien ci-dessous. L'e-mail part si l'envoi est configuré. ${url}`
        : `Invitation envoyée à ${email}. Le lien magique ouvre le mariage. Il reste aussi affiché ci-dessous. ${url}`,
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
  await createInvitation({}, formData);
}

export async function resendInvitationAccess(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const next = String(formData.get("next") ?? "");
  if (!/^[0-9a-f]{64}$/.test(token)) return;
  const { invitationRecord, recoverUnconfirmedAccount, buildInvitationConfirmUrl } = await import("@/server/invitation-link");
  const invite = await invitationRecord(token);
  if (!invite) return;
  const follow = next.startsWith("/") ? next : `/invitation/${token}`;
  const recovered = await recoverUnconfirmedAccount(invite.email, follow);
  if (recovered === "confirmed" || recovered === "mailed") {
    redirect(`/invitation/${token}?lien=envoye`);
  }
  const url = await buildInvitationConfirmUrl({
    email: invite.email,
    role: invite.invited_role === "vendor" ? "vendor" : "couple",
    token,
    next: follow,
  });
  if (!url) return;
  const { sendInvitationEmail } = await import("@/server/product-mail");
  const names = await invitationGreetingNames(invite.wedding_id);
  await sendInvitationEmail({
    to: invite.email,
    title: names.title,
    partnerOne: names.partnerOne,
    partnerTwo: names.partnerTwo,
    url,
    role: invite.invited_role === "vendor" ? "vendor" : "couple",
  });
  redirect(`/invitation/${token}?lien=envoye`);
}

async function invitationGreetingNames(weddingId: string) {
  const { serviceClient } = await import("@/server/service");
  const admin = serviceClient();
  const { data } = admin
    ? await admin.from("weddings").select("partner_one_name, partner_two_name").eq("id", weddingId).maybeSingle()
    : { data: null };
  const partnerOne = data?.partner_one_name ?? "";
  const partnerTwo = data?.partner_two_name ?? "";
  return {
    partnerOne,
    partnerTwo,
    title: partnerOne && partnerTwo ? `${partnerOne} & ${partnerTwo}` : "Votre mariage",
  };
}

export async function acceptInvitation(formData: FormData) {
  await requireSession();
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error || !data) {
    redirect(`/invitation/${token}?error=${encodeURIComponent(messageFromError(error))}`);
  }
  const { notifyUser } = await import("@/server/notify");
  const session = await requireSession();
  await notifyUser({
    userId: session.userId,
    weddingId: String(data),
    eventType: "invitation_accepted",
    eventKey: `${token}:accepted`,
    body: "Invitation acceptée",
    href: `/mariage/${data}`,
  });
  revalidatePath("/nouveautes");
  const { invitationFollowPath } = await import("@/lib/domain/couple-notify");
  const next = String(formData.get("next") ?? "");
  redirect(invitationFollowPath(`/invitation/${token}?next=${encodeURIComponent(next)}`, String(data)));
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
