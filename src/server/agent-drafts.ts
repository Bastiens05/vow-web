import { createClient } from "@/lib/supabase/server";

export const AGENT_DRAFTS_TITLE = "__ringlink_agent_drafts__";

export type AgentDraft = {
  id: string;
  domain: string;
  title: string;
  body: string;
  status: "a_valider" | "valide" | "ignore";
  createdAt: string;
};

export async function loadAgentDrafts(vendorId: string): Promise<AgentDraft[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("vendor_document_templates")
    .select("note")
    .eq("vendor_id", vendorId)
    .eq("title", AGENT_DRAFTS_TITLE)
    .maybeSingle();
  if (!data?.note) return [];
  try {
    const parsed = JSON.parse(data.note) as AgentDraft[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveAgentDrafts(vendorId: string, drafts: AgentDraft[]): Promise<void> {
  const supabase = await createClient();
  const note = JSON.stringify(drafts.slice(0, 30));
  const { data } = await supabase
    .from("vendor_document_templates")
    .select("id")
    .eq("vendor_id", vendorId)
    .eq("title", AGENT_DRAFTS_TITLE)
    .maybeSingle();
  if (data?.id) {
    await supabase.from("vendor_document_templates").update({ note }).eq("id", data.id).eq("vendor_id", vendorId);
    return;
  }
  await supabase.from("vendor_document_templates").insert({
    vendor_id: vendorId,
    title: AGENT_DRAFTS_TITLE,
    note,
    required: false,
    position: 9998,
  });
}

export async function addAgentDraft(vendorId: string, draft: Omit<AgentDraft, "id" | "status" | "createdAt">): Promise<AgentDraft> {
  const drafts = await loadAgentDrafts(vendorId);
  const saved: AgentDraft = {
    ...draft,
    id: crypto.randomUUID(),
    status: "a_valider",
    createdAt: new Date().toISOString(),
  };
  await saveAgentDrafts(vendorId, [saved, ...drafts]);
  return saved;
}
