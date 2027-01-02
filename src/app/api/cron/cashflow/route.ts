import { featureEnabled } from "@/lib/domain/plans";
import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";
import { serviceClient } from "@/server/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  if (!featureEnabled("cashflow")) return Response.json({ ok: true, skipped: true });
  const supabase = serviceClient();
  if (!supabase) return Response.json({ ok: false }, { status: 500 });
  const { error } = await supabase.rpc("rebuild_cashflow");
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true });
}
