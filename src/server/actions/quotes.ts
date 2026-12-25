"use server";

import { revalidatePath } from "next/cache";
import { draftFromModelText, type QuoteDraft } from "@/lib/domain/quote-extract";
import { isOfferedCategory } from "@/lib/domain/categories";
import { messageFromError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { coupleCanAcceptQuote, quoteAcceptWroteOne } from "@/lib/domain/quote-accept";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";
import { serviceClient } from "@/server/service";
import { createInvitation } from "@/server/actions/weddings";

async function coupleClient(weddingId: string) {
  await requireSession();
  const space = await getWeddingSpace(weddingId);
  if (!(space.role === "couple" || space.actingAsCouple)) return null;
  return createClient();
}

async function tryExtract(fileName: string): Promise<QuoteDraft> {
  if (process.env.AI_ASSISTANT_ENABLED !== "true") return draftFromModelText("");
  const key = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN;
  if (!key) return draftFromModelText("");
  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: `Le couple a déposé un devis nommé « ${fileName} ». Réponds uniquement un JSON {"business_name","category","email","phone","amount_cents"}. category parmi photographer, videographer, dj, florist, caterer, venue, planner, beauty, officiant, other. Si une valeur est inconnue, laisse-la vide. N'invente pas d'e-mail.`,
          },
        ],
      }),
    });
    if (!response.ok) return draftFromModelText("");
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return draftFromModelText(body.choices?.[0]?.message?.content ?? "");
  } catch {
    return draftFromModelText("");
  }
}

export async function acceptQuote(formData: FormData): Promise<ActionState> {
  const weddingId = String(formData.get("wedding_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const session = await requireSession();
  const space = await getWeddingSpace(weddingId);
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("wedding_members")
    .select("member_role")
    .eq("wedding_id", weddingId)
    .eq("user_id", session.userId)
    .maybeSingle();
  const { data: quote } = await supabase.from("quotes").select("id, status, wedding_id").eq("id", id).eq("wedding_id", weddingId).maybeSingle();
  const allowed = coupleCanAcceptQuote({
    isCoupleMember: membership?.member_role === "couple" || space.actingAsCouple,
    quoteWeddingId: quote?.wedding_id ?? "",
    weddingId,
    status: quote?.status ?? "",
  });
  if (!allowed.ok) return { error: allowed.error };

  const rpc = await supabase.rpc("accept_wedding_quote", { p_quote: id });
  if (!rpc.error && rpc.data) {
    revalidatePath(`/mariage/${weddingId}/devis`);
    return { success: "Devis accepté." };
  }

  const admin = serviceClient();
  if (admin) {
    const updated = await admin.from("quotes").update({ status: "accepted" }).eq("id", id).eq("wedding_id", weddingId).eq("status", "sent").select("id");
    if (!updated.error && quoteAcceptWroteOne(updated.data?.length ?? 0)) {
      revalidatePath(`/mariage/${weddingId}/devis`);
      return { success: "Devis accepté." };
    }
  }

  const direct = await supabase.from("quotes").update({ status: "accepted" }).eq("id", id).eq("wedding_id", weddingId).eq("status", "sent").select("id");
  if (!direct.error && quoteAcceptWroteOne(direct.data?.length ?? 0)) {
    revalidatePath(`/mariage/${weddingId}/devis`);
    return { success: "Devis accepté." };
  }
  return { error: "Le devis n'a pas pu être accepté. Aucune ligne n'a été mise à jour." };
}

export async function startQuoteIntake(
  weddingId: string,
  input: { storagePath: string; fileName: string; mimeType: string },
): Promise<ActionState & { id?: string; draft?: QuoteDraft }> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  if (!input.storagePath.startsWith(`${weddingId}/`)) return { error: "Fichier invalide." };
  const draft = await tryExtract(input.fileName);
  const { data, error } = await supabase
    .from("quote_intakes")
    .insert({
      wedding_id: weddingId,
      storage_path: input.storagePath,
      file_name: input.fileName,
      mime_type: input.mimeType,
      business_name: draft.businessName,
      category: draft.category,
      email: draft.email,
      phone: draft.phone,
      amount_cents: draft.amountCents,
    })
    .select("id")
    .single();
  if (error || !data) return { error: error ? messageFromError(error) : "Le devis n'a pas été enregistré." };
  return { success: "Vérifiez les informations avant d'envoyer l'invitation.", id: data.id, draft };
}

export async function confirmQuoteInvite(weddingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await coupleClient(weddingId);
  if (!supabase) return { error: "Réservé aux mariés." };
  const id = String(formData.get("intake_id") ?? "");
  const business = String(formData.get("business_name") ?? "").trim();
  const rawCategory = String(formData.get("category") ?? "");
  const category = rawCategory === "makeup" || rawCategory === "beauty" ? "hair" : rawCategory;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const euros = Number(String(formData.get("amount") ?? "").replace(",", "."));
  if (business.length < 2) return { error: "Indiquez le nom." };
  if (!isOfferedCategory(category)) return { error: "Choisissez un métier de la liste." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Indiquez un e-mail valide." };
  const invite = new FormData();
  invite.set("wedding_id", weddingId);
  invite.set("role", "vendor");
  invite.set("email", email);
  invite.set("invitee_name", business);
  invite.set("invitee_trade", category);
  const sent = await createInvitation({}, invite);
  if (sent.error) return sent;
  const amount = Number.isFinite(euros) && euros >= 0 ? Math.round(euros * 100) : null;
  const { error } = await supabase
    .from("quote_intakes")
    .update({ business_name: business, category, email, phone, amount_cents: amount, status: "sent" })
    .eq("id", id)
    .eq("wedding_id", weddingId);
  if (error) return { error: messageFromError(error) };
  if (amount !== null) {
    await supabase.from("budget_lines").insert({
      wedding_id: weddingId,
      label: business,
      amount_cents: amount,
      sort_order: 50,
    });
  }
  revalidatePath(`/mariage/${weddingId}/equipe`);
  revalidatePath(`/mariage/${weddingId}/documents`);
  revalidatePath(`/mariage/${weddingId}/budget`);
  return { success: sent.success ?? "Invitation envoyée." };
}
