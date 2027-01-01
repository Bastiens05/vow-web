import {
  AGENT_ASSISTANT_DEFAULTS,
  namesTableMissing,
  resolveAssistantNames,
  type AgentAssistantNames,
} from "@/lib/domain/agent-assistants";
import { createClient } from "@/lib/supabase/server";

export async function loadAgentNames(vendorId: string): Promise<{ names: AgentAssistantNames; ready: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendor_agent_names" as never).select("names").eq("vendor_id", vendorId).maybeSingle();
  if (error && namesTableMissing(error)) {
    return { names: { ...AGENT_ASSISTANT_DEFAULTS }, ready: false };
  }
  const row = data as { names?: unknown } | null;
  return { names: resolveAssistantNames(row?.names), ready: !error };
}
