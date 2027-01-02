import { NextResponse } from "next/server";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { galleryObjectKeys } from "@/lib/domain/gallery-catalog";
import { createObjectStore } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { appendGalleryPhoto, galleryUploadBlocked, loadGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;

  const body = (await request.json()) as {
    weddingId?: string;
    id?: string;
    name?: string;
    size?: number;
    section?: string;
    takenAt?: string;
    importOrder?: "exif" | "pixieset";
    multipart?: { key: string; uploadId: string; parts: { partNumber: number; etag: string }[] };
  };
  const weddingId = String(body.weddingId ?? "");
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const id = String(body.id ?? "");
  const name = String(body.name ?? "").slice(0, 180);
  if (!id || !name) return NextResponse.json({ error: "Photo incomplète." }, { status: 400 });
  const supabase = await createClient();
  const store = createObjectStore(supabase);
  const keys = galleryObjectKeys({
    backend: store.backend,
    vendorId: space.session.vendor?.id ?? "",
    weddingId,
    userId: space.session.userId,
    photoId: id,
  });
  if (body.multipart?.uploadId) {
    const { galleryKeyBelongsToWedding } = await import("@/lib/domain/gallery-keys");
    if (
      body.multipart.key !== keys.hdKey ||
      !galleryKeyBelongsToWedding({
        key: body.multipart.key,
        weddingId,
        userId: space.session.userId,
        vendorId: space.session.vendor?.id,
      })
    ) {
      return NextResponse.json({ error: "Clé de fichier refusée." }, { status: 403 });
    }
    await store.completeMultipart?.(body.multipart.key, body.multipart.uploadId, body.multipart.parts);
  }
  const catalog = await loadGalleryCatalog(weddingId);
  if (!catalog.photos.some((photo) => photo.id === id)) {
    const quota = await galleryUploadBlocked(space.session, Number(body.size ?? 0));
    if (quota.blocked) return NextResponse.json({ error: quota.message, upgrade: quota.plan !== "studio" }, { status: 409 });
  }
  const section = String(body.section ?? "Galerie").slice(0, 80) || "Galerie";
  if (!space.session.vendor?.id) return NextResponse.json({ error: "403" }, { status: 403 });
  await appendGalleryPhoto(
    weddingId,
    {
      id,
      name,
      size: Number(body.size ?? 0),
      section,
      hdKey: keys.hdKey,
      thumbKey: keys.thumbKey,
      webKey: keys.webKey,
      takenAt: String(body.takenAt ?? new Date().toISOString()),
      favorite: false,
      position: 0,
    },
    { vendorId: space.session.vendor.id, importOrder: body.importOrder },
  );

  const vendorId = space.session.vendor?.id;
  if (vendorId) {
    let deliveryId = (
      await supabase.from("deliveries").select("id").eq("wedding_id", weddingId).eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(1).maybeSingle()
    ).data?.id;
    if (!deliveryId) {
      const created = await supabase.from("deliveries").insert({ wedding_id: weddingId, vendor_id: vendorId, title: "Galerie" }).select("id").single();
      deliveryId = created.data?.id;
    }
    if (deliveryId) {
      await supabase.from("delivery_files").insert({
        delivery_id: deliveryId,
        storage_path: keys.webKey,
        file_name: `${section}/${name}`.slice(0, 180),
        mime_type: "image/jpeg",
        size_bytes: Number(body.size ?? 0),
      });
    }
  }
  return NextResponse.json({ ok: true });
}
