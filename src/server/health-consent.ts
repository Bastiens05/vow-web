import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

const KEY = "healthConsent";

function asRecord(value: Json | null | undefined): Record<string, Json | undefined> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, Json | undefined>;
}

export async function coupleHealthConsent(weddingId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  const facts = asRecord(data?.facts ?? null);
  const consent = facts[KEY];
  if (!consent || typeof consent !== "object" || Array.isArray(consent)) return false;
  return Boolean((consent as { granted?: boolean }).granted);
}

export async function saveCoupleHealthConsent(weddingId: string, granted: boolean, actorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  const facts = asRecord(data?.facts ?? null);
  const next = {
    ...facts,
    [KEY]: {
      granted,
      at: new Date().toISOString(),
      by: actorId,
      purpose: "restauration",
    },
  };
  const { error } = await supabase.from("wedding_profile").upsert({
    wedding_id: weddingId,
    facts: next as Json,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
