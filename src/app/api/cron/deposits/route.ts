import { deliverOutbox } from "@/server/product-mail";
import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";
import { serviceClient } from "@/server/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  const supabase = serviceClient();
  if (!supabase) return Response.json({ ok: false }, { status: 500 });
  const { data, error } = await supabase.rpc("run_deposit_reminders");
  if (error) return Response.json({ ok: false }, { status: 500 });
  const mailed = await deliverOutbox();
  return Response.json({ ok: true, sent: data ?? 0, mailed });
}
