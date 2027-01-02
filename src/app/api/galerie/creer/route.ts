import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { emptyCatalog } from "@/lib/domain/gallery-catalog";
import { galleryCatalogExists, saveGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as { weddingId?: string };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  if (await galleryCatalogExists(weddingId)) {
    return NextResponse.json({ error: "Cette galerie existe déjà." }, { status: 409 });
  }
  await saveGalleryCatalog(weddingId, emptyCatalog(), { vendorId: space.session.vendor?.id });
  return NextResponse.json({ ok: true, href: `/mariage/${weddingId}/galerie` });
}
