"use server";

import { revalidatePath } from "next/cache";
import { eurosToCents } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export async function saveCopilotQuoteDraft(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (formData.get("confirm") !== "yes" || !session.vendor) return;
  if (session.featurePlan === "essentiel" && !session.isAdmin) return;
  const weddingId = String(formData.get("wedding_id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const cents = eurosToCents(String(formData.get("amount") ?? ""));
  if (!weddingId || title.length < 2 || cents === null) return;
  const space = await getWeddingSpace(weddingId);
  if (space.role === "couple" || space.actingAsCouple || space.readOnly) return;
  const supabase = await createClient();
  const { data } = await supabase.from("quotes").select("number").eq("vendor_id", session.vendor.id).order("number", { ascending: false }).limit(1);
  const { error } = await supabase.from("quotes").insert({
    wedding_id: weddingId,
    vendor_id: session.vendor.id,
    number: (data?.[0]?.number ?? 0) + 1,
    title,
    amount_cents: cents,
  });
  if (error) return;
  revalidatePath(`/mariage/${weddingId}/devis`);
}
