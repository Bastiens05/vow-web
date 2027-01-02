import { NextResponse } from "next/server";
import { GALLERY_JPEG_MAX, galleryObjectKeys, isDuplicate } from "@/lib/domain/gallery-catalog";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { createObjectStore } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { galleryUploadBlocked, loadGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as { weddingId?: string; name?: string; size?: number; type?: string; section?: string };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const name = String(body.name ?? "").slice(0, 180);
  const size = Number(body.size ?? 0);
  const type = body.type || "image/jpeg";
  if (!name || size <= 0 || size > GALLERY_JPEG_MAX || (type !== "image/jpeg" && type !== "image/png")) {
    const reason = !name
      ? "Fichier refusé."
      : type !== "image/jpeg" && type !== "image/png"
        ? `${name} : format non accepté. Formats acceptés : JPG, PNG. Taille max : 40 Mo`
        : `${name} : fichier trop volumineux. Formats acceptés : JPG, PNG. Taille max : 40 Mo`;
    return NextResponse.json({ error: reason }, { status: 400 });
  }
  const catalog = await loadGalleryCatalog(weddingId);
  if (isDuplicate(catalog, name, size)) return NextResponse.json({ duplicate: true });
  const quota = await galleryUploadBlocked(space.session, size);
  if (quota.blocked) return NextResponse.json({ error: quota.message, upgrade: quota.plan !== "studio" }, { status: 409 });
  const id = crypto.randomUUID();
  const supabase = await createClient();
  const store = createObjectStore(supabase);
  const keys = galleryObjectKeys({
    backend: store.backend,
    vendorId: space.session.vendor?.id ?? "",
    weddingId,
    userId: space.session.userId,
    photoId: id,
  });
  const multipart = store.createMultipart ? await store.createMultipart(keys.hdKey, type, size) : null;
  const [hd, thumb, web] = await Promise.all([
    multipart ? Promise.resolve(null) : store.presignPut(keys.hdKey, type),
    store.presignPut(keys.thumbKey, "image/jpeg"),
    store.presignPut(keys.webKey, "image/jpeg"),
  ]);
  return NextResponse.json({
    id,
    section: String(body.section ?? "Galerie").slice(0, 80),
    hd,
    thumb,
    web,
    multipart,
    backend: store.backend,
  });
}
