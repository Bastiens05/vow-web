import { clipText } from "@/lib/domain/assistant";
import {
  COPILOT_DEMO_NOTE,
  copilotAiKey,
  demoCopilotPreview,
  type CopilotActionId,
} from "@/lib/domain/copilot";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listMessages } from "@/server/data";

export type CopilotPreview = {
  action: CopilotActionId;
  title: string;
  body: string;
  draft?: string;
  amount?: string;
  demo: boolean;
  note: string | null;
  weddingId: string;
};

async function weddingContext(weddingId: string): Promise<{ title: string; context: string }> {
  const space = await getWeddingSpace(weddingId);
  const supabase = await createClient();
  const messages = await listMessages(weddingId, space.session.userId, space.session.userId);
  const recent = messages.slice(-8).map((message) => `${message.mine ? "Moi" : "Couple"} : ${clipText(message.body, 160)}`);
  const [{ data: quotes }, { data: slots }] = await Promise.all([
    supabase.from("quotes").select("title, status, amount_cents").eq("wedding_id", weddingId).order("number", { ascending: false }).limit(4),
    supabase.from("timeline_slots").select("title, starts_at").eq("wedding_id", weddingId).order("sort_order").limit(8),
  ]);
  const context = [
    `Mariage : ${space.title}, ${space.wedding.wedding_date}.`,
    recent.length ? `Messages :\n${recent.join("\n")}` : "Messages : aucun.",
    quotes?.length ? `Devis : ${quotes.map((quote) => `${quote.title} (${quote.status})`).join(", ")}.` : "Devis : aucun.",
    slots?.length ? `Déroulé : ${slots.map((slot) => `${slot.starts_at.slice(0, 5)} ${slot.title}`).join(", ")}.` : "Déroulé : aucun.",
  ].join("\n");
  return { title: space.title, context };
}

function promptFor(action: CopilotActionId): string {
  if (action === "messages") return "Résume les messages du couple en 4 phrases maximum. N'invente rien.";
  if (action === "reply") return "Propose une réponse courte au couple. N'envoie rien. Réponds uniquement avec le texte de la réponse.";
  if (action === "quote") return "Prépare un brouillon de devis : une ligne de titre, puis un montant en euros si le contexte le permet. N'enregistre rien.";
  return "Liste ce qui reste à faire avant le Jour J, une ligne par point. N'invente rien.";
}

async function askModel(action: CopilotActionId, context: string): Promise<string | null> {
  const key = copilotAiKey();
  if (!key) return null;
  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        max_tokens: 400,
        temperature: 0.3,
        messages: [
          { role: "system", content: "Tu aides un prestataire Ringlink, en français, avec vouvoiement. Tu ne déclenches aucune action." },
          { role: "user", content: `${promptFor(action)}\n\n${context}` },
        ],
      }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content?.trim() ?? "";
    return text || null;
  } catch {
    return null;
  }
}

export async function buildCopilotPreview(weddingId: string, action: CopilotActionId): Promise<CopilotPreview> {
  const { title, context } = await weddingContext(weddingId);
  const modelText = await askModel(action, context);
  if (!modelText) {
    const demo = demoCopilotPreview(action, title);
    return { action, ...demo, demo: true, note: COPILOT_DEMO_NOTE, weddingId };
  }
  if (action === "reply") return { action, title: "Réponse proposée", body: modelText, draft: modelText, demo: false, note: null, weddingId };
  if (action === "quote") {
    const amount = /(\d[\d\s]{1,8})\s*€/.exec(modelText)?.[1]?.replace(/\s/g, "") ?? "";
    return { action, title: "Brouillon de devis", body: modelText, draft: modelText.split("\n")[0]?.slice(0, 80) || "Devis", amount, demo: false, note: null, weddingId };
  }
  return {
    action,
    title: action === "messages" ? "Résumé des messages" : "Avant le Jour J",
    body: modelText,
    demo: false,
    note: null,
    weddingId,
  };
}
