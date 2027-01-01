import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type RdvAnswer = { fallback: string; note: string };

const RDV_KEY = "__ringlink_rdv";

function asRecord(value: unknown): Record<string, RdvAnswer> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, RdvAnswer> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as { fallback?: unknown; note?: unknown };
    out[key] = {
      fallback: typeof row.fallback === "string" ? row.fallback : "",
      note: typeof row.note === "string" ? row.note : "",
    };
  }
  return out;
}

export async function loadRdvAnswer(vendorId: string, questionIndex: number): Promise<RdvAnswer> {
  const supabase = await createClient();
  const dedicated = await supabase
    .from("vendor_rdv_answers" as never)
    .select("fallback, note")
    .eq("vendor_id", vendorId)
    .eq("question_index", questionIndex)
    .maybeSingle();
  if (!dedicated.error && dedicated.data) {
    const row = dedicated.data as { fallback?: string; note?: string };
    return { fallback: row.fallback ?? "", note: row.note ?? "" };
  }
  const { data } = await supabase.from("tech_templates").select("fields").eq("vendor_id", vendorId).maybeSingle();
  const fields = data?.fields && typeof data.fields === "object" && !Array.isArray(data.fields) ? data.fields : {};
  const answers = asRecord((fields as Record<string, unknown>)[RDV_KEY]);
  return answers[String(questionIndex)] ?? { fallback: "", note: "" };
}

export async function saveRdvAnswer(vendorId: string, questionIndex: number, answer: RdvAnswer): Promise<string | null> {
  const supabase = await createClient();
  const fallback = answer.fallback.slice(0, 40);
  const note = answer.note.slice(0, 2000);
  const dedicated = await supabase.from("vendor_rdv_answers" as never).upsert(
    {
      vendor_id: vendorId,
      question_index: questionIndex,
      fallback,
      note,
      updated_at: new Date().toISOString(),
    } as never,
    { onConflict: "vendor_id,question_index" },
  );
  if (!dedicated.error) return null;

  const { data } = await supabase.from("tech_templates").select("fields").eq("vendor_id", vendorId).maybeSingle();
  const current = data?.fields && typeof data.fields === "object" && !Array.isArray(data.fields) ? { ...(data.fields as Record<string, unknown>) } : {};
  const answers = asRecord(current[RDV_KEY]);
  answers[String(questionIndex)] = { fallback, note };
  current[RDV_KEY] = answers;
  const { error } = await supabase.from("tech_templates").upsert({ vendor_id: vendorId, fields: current as Json });
  return error?.message ?? null;
}
