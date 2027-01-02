import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { loadGalleryCatalog, saveGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as { weddingId?: string; id?: string; favorite?: boolean };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  const couple = space.actingAsCouple || space.role === "couple";
  const allowed = canAccessPrivateGallery({
    couple,
    vendorCategory: space.session.vendor?.category,
  });
  if (!allowed) return NextResponse.json({ error: "403" }, { status: 403 });
  const catalog = await loadGalleryCatalog(weddingId);
  catalog.photos = catalog.photos.map((photo) => (photo.id === body.id ? { ...photo, favorite: Boolean(body.favorite) } : photo));
  if (couple) await saveGalleryCatalog(weddingId, catalog, { coupleFavoritesOnly: true });
  else await saveGalleryCatalog(weddingId, catalog, { vendorId: space.session.vendor?.id });
  return NextResponse.json({ ok: true, count: catalog.photos.filter((photo) => photo.favorite).length });
}
