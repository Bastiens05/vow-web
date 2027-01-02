"use server";

import { revalidatePath } from "next/cache";
import { isVendorCategory } from "@/lib/domain/categories";
import { canCreateLifetimeInvite, canCreateTesterInvite, testerPlacesLabel } from "@/lib/domain/beta-testers";
import { normalizeEmail } from "@/lib/domain/validation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

async function requireAdmin() {
  const session = await requireSession();
  if (!session.isAdmin) return null;
  return session;
}

export async function createBetaTesterInvite(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  if (!session) return { error: "Réservé aux administrateurs." };
  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim();
  const email = emailRaw ? normalizeEmail(emailRaw) : "";
  const trade = String(formData.get("trade") ?? "photographer");
  const note = String(formData.get("note") ?? "").trim();
  const lifetime = formData.get("lifetime_studio") === "1";
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Indiquez un e-mail valide." };
  if (!isVendorCategory(trade)) return { error: "Choisissez un métier." };
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("beta_tester_invites" as never)
    .select("status, expires_at, used_at, revoked_at, lifetime_studio");
  const invites = (existing ?? []) as {
    status: "created" | "used" | "revoked";
    expires_at: string;
    used_at?: string | null;
    revoked_at?: string | null;
    lifetime_studio?: boolean | null;
  }[];
  if (lifetime) {
    if (!canCreateLifetimeInvite(invites)) return { error: "L'accès Studio offert à vie est déjà attribué (1 / 1)." };
  } else {
    const takenRpc = (await supabase.rpc("beta_tester_places_taken" as never)) as { data: number | null };
    const taken = typeof takenRpc.data === "number" ? takenRpc.data : 0;
    if (!canCreateTesterInvite(taken)) {
      return { error: `Les 20 places testeurs sont prises (${testerPlacesLabel(taken)}).` };
    }
  }
  const { error } = await supabase.rpc("create_beta_tester_invite" as never, {
    p_name: name,
    p_email: email || null,
    p_trade: trade,
    p_note: note,
    p_lifetime: lifetime,
  } as never);
  if (error) {
    if (error.message?.includes("20 places")) return { error: "Les 20 places testeurs sont prises." };
    if (error.message?.includes("offert à vie")) return { error: "L'accès Studio offert à vie est déjà attribué (1 / 1)." };
    if (error.message?.includes("e-mail")) return { error: "Indiquez un e-mail valide." };
    return { error: "L'invitation n'a pas pu être créée." };
  }
  revalidatePath("/admin/testeurs");
  return { success: "Invitation créée. Copiez le lien et envoyez-le vous-même. Aucun e-mail n'est parti." };
}

export async function revokeBetaTesterInvite(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;
  const id = String(formData.get("invite_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.rpc("revoke_beta_tester_invite" as never, { p_id: id } as never);
  revalidatePath("/admin/testeurs");
}

export async function markBetaFeedbackTreated(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  if (!session) return;
  const id = String(formData.get("feedback_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.rpc("mark_beta_feedback_treated" as never, { p_id: id } as never);
  revalidatePath("/admin/avis");
}
