import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";
import { runDueFollowups } from "@/server/followups";

export const dynamic = "force-dynamic";

async function handle(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  const result = await runDueFollowups();
  return Response.json({ ok: true, ...result });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
