"use server";

import { revalidatePath } from "next/cache";
import { resolveAssistantNames, sanitizeAssistantName, type AgentDomain } from "@/lib/domain/agent-assistants";
import { createClient } from "@/lib/supabase/server";
import { loadAgentNames } from "@/server/agent-names";
import { requireSession } from "@/server/session";
import type { ActionState } from "@/server/actions/auth";

export async function renameAgentAssistantState(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await renameAgentAssistant(formData);
  return { success: "Enregistré" };
}

export async function renameAgentAssistant(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return;
  const current = await loadAgentNames(session.vendor.id);
  if (!current.ready) return;
  const domain = String(formData.get("domain") ?? "") as AgentDomain;
  if (domain !== "finances" && domain !== "prospection" && domain !== "contenu") return;
  const names = resolveAssistantNames({
    ...current.names,
    [domain]: sanitizeAssistantName(String(formData.get("name") ?? ""), domain),
  });
  const supabase = await createClient();
  await supabase.from("vendor_agent_names" as never).upsert({
    vendor_id: session.vendor.id,
    names,
    updated_at: new Date().toISOString(),
  } as never);
  revalidatePath("/agent");
  revalidatePath("/reglages");
}
