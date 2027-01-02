import { runDueFollowups } from "@/server/followups";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await runDueFollowups();
  return Response.json({ ok: true, ...result });
}
