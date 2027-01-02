import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";
import { runDueFollowups } from "@/server/followups";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  const result = await runDueFollowups();
  return Response.json({ ok: true, ...result });
}
