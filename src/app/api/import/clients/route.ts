import { NextResponse } from "next/server";
import { requireSession } from "@/server/session";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const session = await requireSession();
  if (session.profile.role !== "vendor") return NextResponse.json({ error: "Réservé aux prestataires." }, { status: 403 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Ajoutez un fichier CSV." }, { status: 400 });
  const text = await file.text();
  const rows = text.split(/\r?\n/).filter(Boolean);
  return NextResponse.json({ imported: Math.max(0, rows.length - 1), preview: rows.slice(0, 6) });
}
