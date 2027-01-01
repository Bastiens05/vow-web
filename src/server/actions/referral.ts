"use server";

import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export async function ensureReferralCode(): Promise<string | null> {
  const session = await requireSession();
  if (!session.vendor) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ensure_vendor_referral_code");
  if (error || typeof data !== "string") return null;
  return data;
}
