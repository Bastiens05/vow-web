import { NextResponse } from "next/server";
import { galleryKeyBelongsToWedding } from "@/lib/domain/gallery-keys";
import { createLocalStore } from "@/lib/gallery-storage/local-store";
import { r2Configured } from "@/lib/gallery-storage/object-store";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/session";

function localEnabled() {
  return !r2Configured() && Boolean(process.env.GALLERY_LOCAL_DIR || process.env.GALLERY_STORAGE === "local");
}

async function authorizeLocalKey(key: string): Promise<NextResponse | null> {
  const session = await getSession();
  if (!session) return new NextResponse("Connexion requise", { status: 401 });
  const weddingId = key.split("/")[0] ?? "";
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("wedding_members")
    .select("member_role")
    .eq("wedding_id", weddingId)
    .eq("user_id", session.userId)
    .maybeSingle();
  if (!membership) return new NextResponse("Introuvable", { status: 404 });
  if (
    !galleryKeyBelongsToWedding({
      key,
      weddingId,
      userId: session.userId,
      vendorId: session.vendor?.id,
    }) &&
    membership.member_role !== "couple"
  ) {
    return new NextResponse("Introuvable", { status: 404 });
  }
  if (membership.member_role === "couple" && !key.startsWith(`${weddingId}/`)) {
    return new NextResponse("Introuvable", { status: 404 });
  }
  return null;
}

export async function PUT(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  if (!localEnabled()) return new NextResponse("Introuvable", { status: 404 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key || key.includes("..")) return new NextResponse("Clé invalide", { status: 400 });
  const deniedKey = await authorizeLocalKey(key);
  if (deniedKey) return deniedKey;
  const { FUNCTION_REQUEST_MAX_BYTES, requestBodyTooLarge, tooHeavyMessage } = await import("@/lib/domain/upload-limits");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > 0 && requestBodyTooLarge(declared)) {
    return NextResponse.json({ error: tooHeavyMessage() }, { status: 413 });
  }
  const body = new Uint8Array(await request.arrayBuffer());
  if (requestBodyTooLarge(body.byteLength, FUNCTION_REQUEST_MAX_BYTES)) {
    return NextResponse.json({ error: tooHeavyMessage() }, { status: 413 });
  }
  await createLocalStore().put({ key, body, contentType: request.headers.get("content-type") || "application/octet-stream" });
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  if (!localEnabled()) return new NextResponse("Introuvable", { status: 404 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key || key.includes("..")) return new NextResponse("Clé invalide", { status: 400 });
  const deniedKey = await authorizeLocalKey(key);
  if (deniedKey) return deniedKey;
  const stored = await createLocalStore().get(key);
  if (!stored) return new NextResponse("Introuvable", { status: 404 });
  return new NextResponse(Buffer.from(stored.body), { headers: { "Content-Type": "image/jpeg" } });
}
