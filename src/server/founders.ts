import { foundersOffer, type FoundersOffer } from "@/lib/domain/founders";
import { hasPublicSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

async function repairCountedFounderSeats() {
  const admin = serviceClient();
  if (!admin) return;
  const { data } = await admin
    .from("vendor_billing")
    .select("vendor_id, status, discount_percent, comped, founder_forfeited, beta_tester")
    .eq("status", "active")
    .eq("discount_percent", 30);
  const { claimFounderSeatIfNeeded } = await import("@/server/stripe-sync");
  for (const row of data ?? []) {
    await claimFounderSeatIfNeeded({
      vendorId: row.vendor_id,
      status: row.status,
      comped: row.comped,
      forfeited: row.founder_forfeited,
      betaTester: row.beta_tester,
      discountPercent: row.discount_percent,
    });
  }
}

/** Places fondateurs restantes, via founder_paying_count(). */
export async function loadFoundersOffer(): Promise<FoundersOffer | null> {
  if (!hasPublicSupabaseEnv()) return null;
  await repairCountedFounderSeats();
  const supabase = await createClient();
  const rpc = await supabase.rpc("founder_paying_count");
  if (!rpc.error && typeof rpc.data === "number") return foundersOffer(rpc.data);

  const admin = serviceClient();
  if (admin) {
    const counted = await admin.rpc("founder_paying_count");
    if (!counted.error && typeof counted.data === "number") return foundersOffer(counted.data);
  }
  if (rpc.error && !missing(rpc.error)) return null;
  return null;
}
