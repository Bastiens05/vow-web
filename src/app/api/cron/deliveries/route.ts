import { featureEnabled } from "@/lib/domain/plans";
import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";
import { serviceClient } from "@/server/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  if (!featureEnabled("delivery")) return Response.json({ ok: true, skipped: true });
  const supabase = serviceClient();
  if (!supabase) return Response.json({ ok: false }, { status: 500 });
  const soon = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  const { data } = await supabase.from("delivery_tracks").select("wedding_id, vendor_id, promised_on, step_index").eq("promised_on", soon);
  return Response.json({ ok: true, due: (data ?? []).filter((row) => row.step_index < 4).length });
}
