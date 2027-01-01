"use server";

import { revalidatePath } from "next/cache";
import { loadAgentDrafts, saveAgentDrafts } from "@/server/agent-drafts";
import { requireSession } from "@/server/session";

export async function decideAgentDraft(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) return;
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "ignore" ? "ignore" : "valide";
  const drafts = await loadAgentDrafts(session.vendor.id);
  await saveAgentDrafts(
    session.vendor.id,
    drafts.map((draft) => (draft.id === id ? { ...draft, status: decision } : draft)),
  );
  revalidatePath("/agent");
}
