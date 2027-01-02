import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { movePhotos, sortSectionPhotos, type GallerySort } from "@/lib/domain/gallery-catalog";
import { loadGalleryCatalog, saveGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as {
    weddingId?: string;
    ids?: string[];
    section?: string;
    beforeId?: string | null;
    sort?: Exclude<GallerySort, "position">;
  };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const catalog = await loadGalleryCatalog(weddingId);
  const section = String(body.section ?? "").slice(0, 80);
  if (body.sort && section) {
    catalog.photos = sortSectionPhotos(catalog.photos, section, body.sort);
  } else if (Array.isArray(body.ids) && body.ids.length > 0 && section) {
    catalog.photos = movePhotos(catalog.photos, body.ids.map(String), section, body.beforeId ?? null);
  } else {
    return NextResponse.json({ error: "Ordre incomplet." }, { status: 400 });
  }
  await saveGalleryCatalog(weddingId, catalog, { vendorId: space.session.vendor?.id });
  return NextResponse.json({ ok: true, photos: catalog.photos });
}
