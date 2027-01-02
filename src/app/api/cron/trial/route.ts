import { runTrialLifecycle } from "@/server/trial-purge";
import { purgeJobEnabled } from "@/lib/domain/trial-purge";
import { cronAuthorized, cronUnauthorized } from "@/server/cron-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return cronUnauthorized();
  const result = await runTrialLifecycle();
  return Response.json({
    ok: true,
    purgeEnabled: purgeJobEnabled(),
    ...result,
  });
}
