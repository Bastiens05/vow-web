import { featureEnabled } from "@/lib/domain/plans";
import { serviceClient } from "@/server/service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!featureEnabled("anniversary")) return Response.json({ ok: true, skipped: true });
  const admin = serviceClient();
  if (!admin) return Response.json({ ok: true, sent: 0 });
  const { error } = await admin.from("marketing_optouts").select("id").limit(1);
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true, sent: 0 });
}
