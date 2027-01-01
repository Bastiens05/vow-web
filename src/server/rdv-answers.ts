import type { Json } from "@/lib/database.types";
import { decodeRdvNote, encodeRdvNote, type RdvStoredAnswer } from "@/lib/domain/rdv-answers";
import { createClient } from "@/lib/supabase/server";

export type RdvAnswer = RdvStoredAnswer;

const RDV_KEY = "__ringlink_rdv";

function asRecord(value: unknown): Record<string, RdvAnswer> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, RdvAnswer> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as { fallback?: unknown; note?: unknown; answer?: unknown };
    const decoded = decodeRdvNote(typeof row.note === "string" ? row.note : "");
    out[key] = {
      fallback: typeof row.fallback === "string" ? row.fallback : "",
      note: decoded.note,
      answer: typeof row.answer === "string" && row.answer ? row.answer : decoded.answer,
    };
  }
  return out;
}

function fromStored(fallback: string, note: string): RdvAnswer {
  const decoded = decodeRdvNote(note);
  return { fallback, note: decoded.note, answer: decoded.answer };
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
    return fromStored(row.fallback ?? "", row.note ?? "");
  }
  const { data } = await supabase.from("tech_templates").select("fields").eq("vendor_id", vendorId).maybeSingle();
  const fields = data?.fields && typeof data.fields === "object" && !Array.isArray(data.fields) ? data.fields : {};
  const answers = asRecord((fields as Record<string, unknown>)[RDV_KEY]);
  return answers[String(questionIndex)] ?? { fallback: "", note: "", answer: "" };
}

export async function loadAllRdvAnswers(vendorId: string): Promise<Record<string, RdvAnswer>> {
  const supabase = await createClient();
  const dedicated = await supabase
    .from("vendor_rdv_answers" as never)
    .select("question_index, fallback, note")
    .eq("vendor_id", vendorId);
  if (!dedicated.error && dedicated.data) {
    const out: Record<string, RdvAnswer> = {};
    for (const row of dedicated.data as { question_index: number; fallback?: string; note?: string }[]) {
      out[String(row.question_index)] = fromStored(row.fallback ?? "", row.note ?? "");
    }
    return out;
  }
  const { data } = await supabase.from("tech_templates").select("fields").eq("vendor_id", vendorId).maybeSingle();
  const fields = data?.fields && typeof data.fields === "object" && !Array.isArray(data.fields) ? data.fields : {};
  return asRecord((fields as Record<string, unknown>)[RDV_KEY]);
}

export async function saveRdvAnswer(vendorId: string, questionIndex: number, answer: RdvAnswer): Promise<string | null> {
  const supabase = await createClient();
  const fallback = answer.fallback.slice(0, 40);
  const note = encodeRdvNote(answer.answer, answer.note);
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
  answers[String(questionIndex)] = { fallback, note: answer.note, answer: answer.answer };
  current[RDV_KEY] = answers;
  const { error } = await supabase.from("tech_templates").upsert({ vendor_id: vendorId, fields: current as Json });
  return error?.message ?? null;
}

export async function clearRdvAnswers(vendorId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from("vendor_rdv_answers" as never).delete().eq("vendor_id", vendorId);
}
