import { runTrialLifecycle } from "@/server/trial-purge";
import { purgeJobEnabled } from "@/lib/domain/trial-purge";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await runTrialLifecycle();
  return Response.json({
    ok: true,
    purgeEnabled: purgeJobEnabled(),
    ...result,
  });
}
