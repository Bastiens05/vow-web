"use server";

import { cleanQuickReplies, defaultQuickReplies } from "@/lib/domain/quick-replies";
import type { VendorCategory } from "@/lib/domain/categories";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/server/actions/auth";
import { requireSession } from "@/server/session";

type ReplyRow = { body: string; position: number };

function repliesTable(supabase: Awaited<ReturnType<typeof createClient>>) {
  return supabase.from("vendor_quick_replies" as never) as unknown as {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        order: (column: string) => Promise<{ data: ReplyRow[] | null; error: { message: string } | null }>;
      };
    };
    delete: () => { eq: (column: string, value: string) => Promise<{ error: { message: string } | null }> };
    insert: (rows: { vendor_id: string; body: string; position: number }[]) => Promise<{ error: { message: string } | null }>;
  };
}

function missing(error: { message: string } | null): boolean {
  const message = error?.message ?? "";
  return /vendor_quick_replies/i.test(message) && /schema cache|does not exist|could not find/i.test(message);
}

export async function loadQuickReplies(vendorId: string, category: VendorCategory | null): Promise<string[]> {
  const defaults = defaultQuickReplies(category);
  const supabase = await createClient();
  const { data, error } = await repliesTable(supabase).select("body, position").eq("vendor_id", vendorId).order("position");
  if (error || !data?.length) return defaults;
  return data.map((row) => row.body).filter((body) => body.trim().length > 0).slice(0, 5);
}

export async function saveQuickReplies(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!session.vendor || session.vendor.user_id !== session.userId) return { error: "Réservé au prestataire." };
  const parsed = cleanQuickReplies(formData.getAll("body").map(String));
  if ("error" in parsed) return { error: parsed.error };
  const supabase = await createClient();
  const table = repliesTable(supabase);
  const removed = await table.delete().eq("vendor_id", session.vendor.id);
  if (removed.error) {
    return {
      error: missing(removed.error)
        ? "Les réponses seront enregistrées dès que la base aura été mise à jour."
        : "Les réponses n'ont pas pu être enregistrées.",
    };
  }
  const inserted = await table.insert(parsed.replies.map((body, position) => ({ vendor_id: session.vendor!.id, body, position })));
  if (inserted.error) {
    return {
      error: missing(inserted.error)
        ? "Les réponses seront enregistrées dès que la base aura été mise à jour."
        : "Les réponses n'ont pas pu être enregistrées.",
    };
  }
  return { success: "Réponses enregistrées." };
}
