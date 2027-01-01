import { NextResponse } from "next/server";
import { canAccessPrivateGallery, canDownloadFromGallery, canZipFromGallery } from "@/lib/domain/gallery-access";
import { zipBatches } from "@/lib/domain/gallery-catalog";
import { zipStream } from "@/lib/domain/zip-stream";
import { uniqueZipName } from "@/lib/domain/zip-store";
import { createObjectStore } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { loadGalleryCatalog, recordGalleryDownload } from "@/server/gallery-catalog";
import { getSession } from "@/server/session";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getSession();
  if (!session) return new NextResponse("Connexion requise", { status: 401 });
  const supabase = await createClient();
  const { data: membership } = await supabase.from("wedding_members").select("member_role").eq("wedding_id", id).eq("user_id", session.userId).maybeSingle();
  const couple = membership?.member_role === "couple";
  const photographer =
    session.profile.role === "vendor" &&
    canAccessPrivateGallery({ couple: false, vendorCategory: session.vendor?.category }) &&
    Boolean(membership);
  if (!couple && !photographer) return new NextResponse("Galerie indisponible", { status: 403 });

  const catalog = await loadGalleryCatalog(id);
  if (!canZipFromGallery({ photographer, couple, guest: false, guestZip: catalog.guestZip })) {
    return new NextResponse("Téléchargement fermé", { status: 403 });
  }
  const url = new URL(request.url);
  const section = url.searchParams.get("section");
  const hdAllowed = canDownloadFromGallery({ photographer, couple, guest: false, guestDownload: catalog.guestDownload });
  const variant = url.searchParams.get("v") === "web" || !hdAllowed ? "web" : "hd";
  const lot = Math.max(1, Number(url.searchParams.get("lot") ?? "1") || 1);
  const photos = catalog.photos.filter((photo) => !section || photo.section === section);
  if (photos.length === 0) return new NextResponse("Aucun fichier à télécharger", { status: 404 });
  const batches = zipBatches(photos);
  const batch = batches[lot - 1];
  if (!batch) return new NextResponse("Lot introuvable", { status: 404 });

  await recordGalleryDownload(
    id,
    catalog,
    session.profile.full_name || "Compte",
    `${section ? `Section ${section}` : "Galerie"} · lot ${lot}/${batches.length}`,
    session.vendor?.id,
  );

  const store = createObjectStore(supabase);
  const used = new Set<string>();
  async function* files() {
    for (const photo of batch) {
      const objectKey = variant === "web" ? photo.webKey : photo.hdKey;
      const object =
        store.backend === "r2"
          ? await fetch(await store.presignGet(objectKey, 120)).then(async (response) =>
              response.ok ? { body: new Uint8Array(await response.arrayBuffer()) } : null,
            )
          : await store.get(objectKey);
      if (!object) continue;
      const folder = photo.section ? `${photo.section}/` : "";
      yield { name: uniqueZipName(`${folder}${photo.name}`, used), data: object.body };
    }
  }
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of zipStream(files())) controller.enqueue(chunk);
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
  const next = lot < batches.length ? lot + 1 : null;
  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="galerie-${lot}.zip"`,
      "Cache-Control": "no-store",
      ...(next ? { "X-Gallery-Next-Lot": String(next), Link: `</api/mariage/${id}/galerie?lot=${next}${section ? `&section=${encodeURIComponent(section)}` : ""}>; rel="next"` } : {}),
    },
  });
}
