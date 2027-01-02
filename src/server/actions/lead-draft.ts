"use server";

import { generateText } from "ai";
import { requireSession } from "@/server/session";
import { createClient } from "@/lib/supabase/server";
import { tradeFromVendor } from "@/trades";

export async function draftLeadReply(leadId: string): Promise<{ reply: string; quote: string; label: "IA" } | { error: string }> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return { error: "Réservé aux prestataires." };
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).eq("vendor_id", session.vendor.id).maybeSingle();
  if (!lead) return { error: "Demande introuvable." };
  const { data: offers } = await supabase.from("vendor_offers").select("title, price_cents, description").eq("vendor_id", session.vendor.id);
  const { isOfferOption } = await import("@/lib/domain/offer-options");
  const formules = (offers ?? [])
    .filter((offer) => !isOfferOption(offer))
    .map((offer) => `${offer.title} · ${(offer.price_cents ?? 0) / 100} € · ${offer.description}`)
    .join("\n");
  const { reserveAiBudget } = await import("@/server/ai-budget");
  const { DRAFT_MODEL } = await import("@/lib/domain/assistant");
  if ((await reserveAiBudget(800, 500, DRAFT_MODEL)) === "limited") {
    return { error: "L'assistant a atteint le plafond du mois." };
  }
  try {
    const result = await generateText({
      model: DRAFT_MODEL,
      prompt: `${tradeFromVendor(session.vendor).ai.leadDraftIntro} N'envoie rien. Réponds en français.\nDemande: ${lead.full_names} ${lead.message ?? ""}\nFormules:\n${formules}\nDonne une réponse puis un devis.`,
    });
    const text = result.text.trim();
    return { reply: text, quote: formules || "Aucune formule enregistrée.", label: "IA" };
  } catch {
    return {
      reply: `Bonjour ${lead.full_names || ""}, merci pour votre demande. Je vous propose un échange à partir de mes formules.`,
      quote: formules || "Ajoutez vos formules dans Réglages.",
      label: "IA",
    };
  }
}
