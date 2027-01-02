import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { asPresentation, type GalleryPresentation } from "@/lib/domain/gallery-catalog";
import { hashGalleryPassword, newGuestToken } from "@/lib/gallery/password";
import { loadGalleryCatalog, saveGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as {
    weddingId?: string;
    coverId?: string | null;
    guestDownload?: boolean;
    guestZip?: boolean;
    guestFavorites?: boolean;
    expiresAt?: string | null;
    password?: string | null;
    rotateToken?: boolean;
    section?: { id: string; section: string };
    presentation?: Partial<GalleryPresentation>;
  };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const catalog = await loadGalleryCatalog(weddingId);
  if (body.coverId !== undefined) catalog.coverId = body.coverId;
  if (body.guestDownload !== undefined) catalog.guestDownload = Boolean(body.guestDownload);
  if (body.guestZip !== undefined) catalog.guestZip = Boolean(body.guestZip);
  if (body.guestFavorites !== undefined) catalog.guestFavorites = Boolean(body.guestFavorites);
  if (body.expiresAt !== undefined) catalog.expiresAt = body.expiresAt;
  if (body.rotateToken || (body.password && !catalog.guestToken)) catalog.guestToken = newGuestToken(weddingId);
  if (body.password !== undefined) {
    catalog.guestPasswordHash = body.password && catalog.guestToken ? hashGalleryPassword(catalog.guestToken, body.password) : null;
  }
  if (body.presentation) catalog.presentation = asPresentation({ ...catalog.presentation, ...body.presentation });
  if (body.section?.id) {
    catalog.photos = catalog.photos.map((photo) =>
      photo.id === body.section?.id ? { ...photo, section: body.section.section.slice(0, 80) || photo.section } : photo,
    );
  }
  await saveGalleryCatalog(weddingId, catalog, { vendorId: space.session.vendor?.id });
  return NextResponse.json({
    ok: true,
    guestToken: catalog.guestToken,
    guestDownload: catalog.guestDownload,
    guestZip: catalog.guestZip,
    guestFavorites: catalog.guestFavorites,
    expiresAt: catalog.expiresAt,
    coverId: catalog.coverId,
    hasPassword: Boolean(catalog.guestPasswordHash),
    presentation: catalog.presentation,
  });
}
