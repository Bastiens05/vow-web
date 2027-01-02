import { runTrialLifecycle } from "@/server/trial-purge";
import { purgeJobEnabled } from "@/lib/domain/trial-purge";
import { purgeExpiredTesterApplications } from "@/server/tester-application-purge";
import { serviceClient } from "@/server/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await runTrialLifecycle();
  const applicationsPurged = await purgeExpiredTesterApplications();
  const admin = serviceClient();
  const foundersForfeited = admin
    ? ((await admin.rpc("forfeit_overdue_founder_discounts" as never)) as { data: number | null }).data ?? 0
    : 0;
  return Response.json({
    ok: true,
    purgeEnabled: purgeJobEnabled(),
    applicationsPurged,
    foundersForfeited,
    ...result,
  });
}
