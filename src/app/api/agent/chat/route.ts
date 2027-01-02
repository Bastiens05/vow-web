import { generateText } from "ai";
import { AGENT_MODEL, ASSISTANT_UNAVAILABLE, assistantEnabled } from "@/lib/domain/assistant";
import { AI_BUDGET_REACHED } from "@/lib/domain/ai-budget";
import { reserveAiBudget } from "@/server/ai-budget";
import { assistantForQuestion, type AgentDomain } from "@/lib/domain/agent-assistants";
import { loadAgentNames } from "@/server/agent-names";
import { agentChatStatus } from "@/lib/domain/agent-chat-access";
import { getSession } from "@/server/session";
import { vendorAgentContext } from "@/server/agent-context";
import { tradeFromVendor } from "@/trades";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { addAgentDraft } from "@/server/agent-drafts";

export const maxDuration = 30;

function wantsDraft(question: string): boolean {
  return /prépare|propose un post|relance/i.test(question);
}

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const session = await getSession();
  const status = agentChatStatus(session?.profile.role);
  if (status !== 200 || !session?.vendor) {
    return new Response(status === 403 ? "Réservé aux prestataires." : "Connexion requise.", { status: status === 200 ? 403 : status });
  }
  let question = "";
  try {
    const body = (await request.json()) as { question?: string };
    question = String(body.question ?? "").trim().slice(0, 500);
  } catch {
    return Response.json({ error: "Question illisible." }, { status: 400 });
  }
  if (question.length < 2) return Response.json({ error: "Posez une question." }, { status: 400 });

  const domain = assistantForQuestion(question);
  const loaded = await loadAgentNames(session.vendor.id);
  const assistantName = domain ? loaded.names[domain] : "Ringlink";
  const context = await vendorAgentContext(session);
  if (!assistantEnabled()) {
    return Response.json({ error: ASSISTANT_UNAVAILABLE, ia: true }, { status: 503 });
  }
  const { data: aiSettings } = await (await import("@/lib/supabase/server")).createClient().then((client) =>
    client.from("vendor_ai_settings" as never).select("enabled").eq("vendor_id", session.vendor!.id).maybeSingle(),
  );
  if (!(aiSettings as { enabled?: boolean } | null)?.enabled) {
    return Response.json({ error: "L'agent IA est désactivé.", ia: true }, { status: 403 });
  }
  if ((await reserveAiBudget(800, 500, AGENT_MODEL)) === "limited") {
    return Response.json({ error: AI_BUDGET_REACHED, ia: true }, { status: 429 });
  }

  try {
    const result = await generateText({
      model: AGENT_MODEL,
      system: [
        tradeFromVendor(session.vendor).photoModules
          ? "Tu es l'assistante IA de Ringlink pour un prestataire de mariage."
          : `Tu es l'assistante IA de Ringlink pour un ${session.vendor.category && isVendorCategory(session.vendor.category) ? categoryLabel(session.vendor.category).toLowerCase() : "prestataire"} de mariage.`,
        tradeFromVendor(session.vendor).photoModules
          ? null
          : `Vocabulaire utile : ${tradeFromVendor(session.vendor).ai.vocabulary.join(", ")}.`,
        `Tu réponds en français, uniquement à partir des données ci-dessous. Tu n'inventes aucun chiffre.`,
        "Tu n'envoies aucun message. Si la question demande une relance, une réponse ou un post, tu rédiges un brouillon.",
        "Réponds uniquement en JSON : {\"answer\":\"...\",\"draft\":null} ou {\"answer\":\"...\",\"draft\":{\"title\":\"...\",\"body\":\"...\"}}.",
        context,
      ].filter(Boolean).join("\n"),
      prompt: question,
      maxOutputTokens: 500,
      maxRetries: 0,
      temperature: 0.2,
      providerOptions: {
        gateway: {
          zeroDataRetention: true,
          only: ["google"],
          sort: "cost",
          tags: ["vow-agent"],
        },
      },
    });
    const parsed = parseModelJson(result.text);
    let draftId: string | null = null;
    if (parsed.draft?.body) {
      const saved = await addAgentDraft(session.vendor.id, {
        domain: domain ?? "prospection",
        title: parsed.draft.title || "Brouillon",
        body: parsed.draft.body,
      });
      draftId = saved.id;
    } else if (wantsDraft(question) && parsed.answer) {
      const saved = await addAgentDraft(session.vendor.id, {
        domain: (domain ?? "prospection") as AgentDomain,
        title: question,
        body: parsed.answer,
      });
      draftId = saved.id;
    }
    return Response.json({
      ia: true,
      assistant: assistantName,
      answer: parsed.answer,
      draftId,
      sent: false,
    });
  } catch {
    return Response.json({ error: ASSISTANT_UNAVAILABLE, ia: true }, { status: 503 });
  }
}

function parseModelJson(text: string): { answer: string; draft: { title: string; body: string } | null } {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(text.slice(start, end + 1)) as { answer?: string; draft?: { title?: string; body?: string } | null };
      return {
        answer: String(parsed.answer ?? "").trim() || text.trim(),
        draft: parsed.draft?.body ? { title: String(parsed.draft.title ?? "Brouillon"), body: String(parsed.draft.body) } : null,
      };
    } catch {
      /* plain text */
    }
  }
  return { answer: text.trim(), draft: null };
}
