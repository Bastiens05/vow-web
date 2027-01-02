"use server";

import { revalidatePath } from "next/cache";
import { isVendorCategory } from "@/lib/domain/categories";
import { isWeddingVolume } from "@/lib/domain/volume";
import { TESTER_APPLICATION_WHY_MAX, testerApplicationsClosed } from "@/lib/domain/beta-testers";
import { normalizeEmail } from "@/lib/domain/validation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

export async function submitTesterApplication(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("company_website") ?? "").trim()) {
    return { success: "Candidature envoyée." };
  }
  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const trade = String(formData.get("trade") ?? "photographer");
  const city = String(formData.get("city") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const website = String(formData.get("website") ?? "").trim();
  const weddings = String(formData.get("weddings_per_year") ?? "");
  const why = String(formData.get("why") ?? "").trim();
  if (formData.get("rgpd") !== "1") return { error: "Acceptez la politique de confidentialité." };
  if (firstName.length < 1 || lastName.length < 1) return { error: "Indiquez votre prénom et votre nom." };
  if (!isVendorCategory(trade)) return { error: "Choisissez un métier." };
  if (city.length < 2) return { error: "Indiquez votre ville ou département." };
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Indiquez un e-mail valide." };
  if (!isWeddingVolume(weddings)) return { error: "Indiquez le nombre de mariages par an." };
  if (why.length > TESTER_APPLICATION_WHY_MAX) return { error: "Le texte dépasse 300 caractères." };

  const supabase = await createClient();
  const remainingRpc = (await supabase.rpc("tester_places_remaining" as never)) as { data: number | null };
  const remaining = typeof remainingRpc.data === "number" ? remainingRpc.data : 0;
  if (remaining <= 0 || testerApplicationsClosed(20 - remaining)) {
    return { error: "Liste d'attente" };
  }
  const { error } = await supabase.rpc("submit_tester_application" as never, {
    p_first_name: firstName,
    p_last_name: lastName,
    p_trade: trade,
    p_city: city,
    p_email: email,
    p_website: website,
    p_weddings: weddings,
    p_why: why,
    p_consent: true,
  } as never);
  if (error) {
    if (error.message?.includes("Liste")) return { error: "Liste d'attente" };
    if (error.message?.includes("récemment")) return { error: "Une candidature a déjà été envoyée récemment." };
    return { error: "La candidature n'a pas pu être envoyée." };
  }
  return { success: "Candidature envoyée. Bastien vous répondra lui-même." };
}

export async function refuseTesterApplication(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.isAdmin) return;
  const id = String(formData.get("application_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.rpc("refuse_tester_application" as never, { p_id: id } as never);
  revalidatePath("/admin/testeurs");
}

export async function inviteTesterApplication(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!session.isAdmin) return;
  const id = String(formData.get("application_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { data } = await supabase
    .from("tester_applications" as never)
    .select("id, first_name, last_name, email, trade, status")
    .eq("id", id)
    .maybeSingle();
  const application = data as {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    trade: string;
    status: string;
  } | null;
  if (!application || application.status !== "nouvelle") return;
  const created = await supabase.rpc("create_beta_tester_invite" as never, {
    p_name: `${application.first_name} ${application.last_name}`.trim(),
    p_email: application.email,
    p_trade: application.trade,
    p_note: "Candidature /devenir-testeur",
    p_lifetime: false,
  } as never);
  const inviteId = (created as { data: string | null }).data;
  if (!inviteId) return;
  await supabase.rpc("mark_tester_application_invited" as never, { p_id: id, p_invite: inviteId } as never);
  revalidatePath("/admin/testeurs");
}
