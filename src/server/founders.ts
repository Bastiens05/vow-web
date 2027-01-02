import { foundersOffer, type FoundersOffer } from "@/lib/domain/founders";
import { hasPublicSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/server/service";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

/** Places fondateurs restantes. Les places réservées aux testeurs ne sont pas ouvertes aux autres. */
export async function loadFoundersOffer(): Promise<FoundersOffer | null> {
  if (!hasPublicSupabaseEnv()) return null;
  const supabase = await createClient();
  const reserved = (await supabase.rpc("founder_offer_taken" as never)) as { data: number | null; error: { code?: string; message?: string } | null };
  if (!reserved.error && typeof reserved.data === "number") return foundersOffer(reserved.data);

  const rpc = await supabase.rpc("founder_paying_count");
  if (!rpc.error && typeof rpc.data === "number") return foundersOffer(rpc.data);

  const admin = serviceClient();
  if (admin) {
    const reservedAdmin = (await admin.rpc("founder_offer_taken" as never)) as { data: number | null; error: { code?: string; message?: string } | null };
    if (!reservedAdmin.error && typeof reservedAdmin.data === "number") return foundersOffer(reservedAdmin.data);
    const counted = await admin.rpc("founder_paying_count");
    if (!counted.error && typeof counted.data === "number") return foundersOffer(counted.data);
  }
  if (rpc.error && !missing(rpc.error)) return null;
  return null;
}
