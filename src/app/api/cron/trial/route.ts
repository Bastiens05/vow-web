import { runTrialLifecycle } from "@/server/trial-purge";
import { purgeJobEnabled } from "@/lib/domain/trial-purge";
import { purgeExpiredTesterApplications } from "@/server/tester-application-purge";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await runTrialLifecycle();
  const applicationsPurged = await purgeExpiredTesterApplications();
  return Response.json({
    ok: true,
    purgeEnabled: purgeJobEnabled(),
    applicationsPurged,
    ...result,
  });
}
