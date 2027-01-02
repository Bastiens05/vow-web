import { NextResponse } from "next/server";
import { saveFollowupSetting } from "@/server/followups";
import { requireSession } from "@/server/session";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;
  const session = await requireSession();
  if (session.profile.role !== "vendor") return NextResponse.json({ error: "Réservé aux prestataires." }, { status: 403 });
  const body = (await request.json()) as {
    kind?: string;
    enabled?: boolean;
    delayDays?: number;
    subject?: string;
    body?: string;
    confirmSend?: boolean;
  };
  const result = await saveFollowupSetting({
    kind: String(body.kind ?? ""),
    enabled: Boolean(body.enabled),
    delayDays: Number(body.delayDays ?? 0),
    subject: String(body.subject ?? ""),
    body: String(body.body ?? ""),
    confirmSend: Boolean(body.confirmSend),
  });
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
