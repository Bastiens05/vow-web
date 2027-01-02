import { vendorAccess } from "@/lib/domain/billing";
import { vendorCanWrite } from "@/lib/domain/read-only";
import { createClient as createRawClient } from "@/lib/supabase/raw-server";

export async function rawVendorWritesBlocked(): Promise<boolean> {
  const supabase = await createRawClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId || typeof userId !== "string") return false;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (!profile || profile.role !== "vendor") return false;
  const { data: adminRow } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  const { data: vendor } = await supabase.from("vendor_profiles").select("id").eq("user_id", userId).maybeSingle();
  const { data: billing } = vendor
    ? await supabase
        .from("vendor_billing")
        .select("status, trial_ends_at, tester_until, trial_started_at")
        .eq("vendor_id", vendor.id)
        .maybeSingle()
    : { data: null };
  const access = vendorAccess({
    role: "vendor",
    isAdmin: Boolean(adminRow),
    status: (billing?.status as "trialing" | "active" | "expired" | "tester" | null) ?? null,
    trialEndsAt: billing?.trial_ends_at ?? null,
    testerUntil: billing?.tester_until ?? null,
    trialStartedAt: billing && "trial_started_at" in billing ? billing.trial_started_at : null,
  });
  return !vendorCanWrite(access.reason);
}
