import { NextResponse } from "next/server";
import { canAccessPrivateGallery, canDownloadFromGallery, galleryExpired } from "@/lib/domain/gallery-access";
import { createObjectStore, r2Configured } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { recordGalleryActivity } from "@/server/gallery-activity";
import { loadGalleryCatalog, recordGalleryDownload, removeGalleryPhoto } from "@/server/gallery-catalog";
import { loadGuestGallery } from "@/server/gallery-guest";
import { getSession } from "@/server/session";
import { getWeddingSpace } from "@/server/data";
import { serviceClient } from "@/server/service";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const weddingParam = url.searchParams.get("mariage") ?? "";
  const guestToken = url.searchParams.get("invite") ?? "";
  const download = url.searchParams.get("download") === "1";
  const variant = url.searchParams.get("v") === "hd" ? "hd" : url.searchParams.get("v") === "thumb" ? "thumb" : "web";

  let photographer = false;
  let couple = false;
  let guest = false;
  let weddingId = weddingParam;
  let catalog;
  let who = "Invité";
  let vendorId: string | null = null;
  const admin = serviceClient();
  let storeClient = admin ?? (await createClient());

  if (guestToken) {
    const opened = await loadGuestGallery(guestToken);
    if (!opened.ok) return new NextResponse(opened.error, { status: opened.status });
    weddingId = opened.weddingId;
    guest = true;
    catalog = opened.catalog;
    if (!admin && !r2Configured()) {
      const session = await getSession();
      if (!session) return new NextResponse("Le lien invité s'ouvre dès que le stockage de production est configuré.", { status: 503 });
    }
  } else {
    const session = await getSession();
    if (!session) return new NextResponse("Connexion requise", { status: 401 });
    const space = await getWeddingSpace(weddingId);
    couple = space.actingAsCouple || space.role === "couple";
    photographer = !couple && space.session.vendor?.category === "photographer";
    const allowed = canAccessPrivateGallery({ couple, vendorCategory: space.session.vendor?.category });
    if (!allowed) return new NextResponse("Galerie indisponible", { status: 403 });
    catalog = await loadGalleryCatalog(weddingId);
    who = session.profile.full_name || "Compte";
    vendorId = space.session.vendor?.id ?? null;
    storeClient = await createClient();
    if (galleryExpired(catalog.expiresAt) && couple) return new NextResponse("Ce lien a expiré.", { status: 410 });
  }

  if (!catalog) return new NextResponse("Galerie indisponible", { status: 503 });
  const photo = catalog.photos.find((item) => item.id === id);
  if (!photo) return new NextResponse("Introuvable", { status: 404 });
  const hdAllowed = canDownloadFromGallery({ photographer, couple, guest, guestDownload: catalog.guestDownload });
  if (variant === "hd" && download && !hdAllowed) {
    return new NextResponse("Téléchargement fermé", { status: 403 });
  }
  const served = variant === "hd" && !hdAllowed ? "web" : variant;
  const key = served === "hd" ? photo.hdKey : served === "thumb" ? photo.thumbKey : photo.webKey;
  if (download || served === "hd") {
    await recordGalleryDownload(weddingId, catalog, who, `${photo.name} · ${served === "hd" ? "HD" : "web"}`, vendorId);
    await recordGalleryActivity({ weddingId, kind: "download", actor: who, photoId: photo.id });
  } else if (served === "web") {
    await recordGalleryActivity({ weddingId, kind: "view", actor: who, photoId: photo.id });
  }
  const store = createObjectStore(storeClient);
  if (store.backend === "r2") {
    const signed = await store.presignGet(key, 120);
    return NextResponse.redirect(signed);
  }
  const object = await store.get(key);
  if (!object) return new NextResponse("Introuvable", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": object.contentType || "image/jpeg",
    "Cache-Control": "private, max-age=60",
  };
  if (download) headers["Content-Disposition"] = `attachment; filename="${photo.name.replace(/"/g, "")}"`;
  return new NextResponse(Buffer.from(object.body), { headers });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;
  const { id } = await context.params;
  const url = new URL(request.url);
  const weddingId = url.searchParams.get("mariage") ?? "";
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const space = await getWeddingSpace(weddingId);
  if (space.actingAsCouple || !canAccessPrivateGallery({ couple: false, vendorCategory: space.session.vendor?.category })) {
    return NextResponse.json({ error: "403" }, { status: 403 });
  }
  const photo = await removeGalleryPhoto(weddingId, id, { vendorId: space.session.vendor?.id });
  if (!photo) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const supabase = await createClient();
  const store = createObjectStore(supabase);
  await store.delete([photo.hdKey, photo.webKey, photo.thumbKey]);
  return NextResponse.json({ ok: true });
}
