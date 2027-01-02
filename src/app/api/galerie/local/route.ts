import { NextResponse } from "next/server";
import { createLocalStore } from "@/lib/gallery-storage/local-store";
import { r2Configured } from "@/lib/gallery-storage/object-store";

function localEnabled() {
  return !r2Configured() && Boolean(process.env.GALLERY_LOCAL_DIR || process.env.GALLERY_STORAGE === "local");
}

export async function PUT(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  if (!localEnabled()) return new NextResponse("Introuvable", { status: 404 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key || key.includes("..")) return new NextResponse("Clé invalide", { status: 400 });
  const body = new Uint8Array(await request.arrayBuffer());
  await createLocalStore().put({ key, body, contentType: request.headers.get("content-type") || "application/octet-stream" });
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  if (!localEnabled()) return new NextResponse("Introuvable", { status: 404 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key || key.includes("..")) return new NextResponse("Clé invalide", { status: 400 });
  const stored = await createLocalStore().get(key);
  if (!stored) return new NextResponse("Introuvable", { status: 404 });
  return new NextResponse(Buffer.from(stored.body), { headers: { "Content-Type": "image/jpeg" } });
}
