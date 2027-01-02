import { NextResponse } from "next/server";
import { requireSession } from "@/server/session";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const session = await requireSession();
  if (session.profile.role !== "vendor") return NextResponse.json({ error: "Réservé aux prestataires." }, { status: 403 });
  const form = await request.formData();
  const drive = String(form.get("drive") ?? "");
  if (drive && process.env.FEATURE_GOOGLE_DRIVE !== "true") {
    return NextResponse.json({ error: "Google Drive est désactivé tant que les identifiants OAuth manquent." }, { status: 409 });
  }
  const file = form.get("file");
  if (file instanceof File) return NextResponse.json({ imported: file.name, bytes: file.size });
  if (drive) return NextResponse.json({ imported: drive });
  return NextResponse.json({ error: "Ajoutez un zip ou un lien Drive." }, { status: 400 });
}
