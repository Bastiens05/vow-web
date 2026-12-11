import { isLandingOnly } from "@/lib/domain/landing-only";
import { featureEnabled } from "@/lib/domain/plans";

export const dynamic = "force-dynamic";

export async function GET() {
  if (isLandingOnly()) return Response.json({ ok: true, skipped: true });
  if (!featureEnabled("anniversary")) return Response.json({ ok: true, skipped: true });
  return Response.json({ ok: true, sent: 0 });
}
