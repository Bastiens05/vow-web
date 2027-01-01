import { foundersOffer, type FoundersOffer } from "@/lib/domain/founders";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

/** Paying vendors already on an active subscription. The founders offer closes at 20. */
export async function loadFoundersOffer(): Promise<FoundersOffer | null> {
  const admin = serviceClient();
  if (admin) {
    const { count, error } = await admin
      .from("vendor_billing")
      .select("vendor_id", { count: "exact", head: true })
      .eq("status", "active")
      .eq("comped", false);
    if (!error && typeof count === "number") return foundersOffer(count);
  }
  const supabase = await createClient();
  const rpc = await supabase.rpc("founder_paying_count" as never);
  if (!rpc.error && typeof (rpc as { data?: unknown }).data === "number") {
    return foundersOffer((rpc as { data: number }).data);
  }
  if (rpc.error && !missing(rpc.error)) return null;
  return null;
}
