import { NextResponse } from "next/server";
import { undoLastClientImport } from "@/server/client-import";
import { requireSession } from "@/server/session";

export async function POST() {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;
  const session = await requireSession();
  if (session.profile.role !== "vendor") return NextResponse.json({ error: "Réservé aux prestataires." }, { status: 403 });
  const result = await undoLastClientImport();
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
