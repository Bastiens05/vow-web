import { NextResponse } from "next/server";
import { zipBatches } from "@/lib/domain/gallery-catalog";
import { zipStream } from "@/lib/domain/zip-stream";
import { uniqueZipName } from "@/lib/domain/zip-store";
import { createObjectStore, r2Configured } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { loadGuestGallery } from "@/server/gallery-guest";
import { recordGalleryDownload } from "@/server/gallery-catalog";
import { serviceClient } from "@/server/service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const opened = await loadGuestGallery(token);
  if (!opened.ok) return new NextResponse(opened.error, { status: opened.status });
  if (!opened.catalog.guestZip) return new NextResponse("Téléchargement fermé", { status: 403 });
  const zipKey = opened.catalog.guestDownload ? "hd" : "web";
  const admin = serviceClient();
  if (!admin && !r2Configured()) return new NextResponse("Stockage invité indisponible", { status: 503 });
  const section = url.searchParams.get("section");
  const lot = Math.max(1, Number(url.searchParams.get("lot") ?? "1") || 1);
  const photos = opened.catalog.photos.filter((photo) => !section || photo.section === section);
  const batches = zipBatches(photos);
  const batch = batches[lot - 1];
  if (!batch) return new NextResponse("Lot introuvable", { status: 404 });
  await recordGalleryDownload(opened.weddingId, opened.catalog, "Invité", `Galerie invités · lot ${lot}/${batches.length}`);
  const store = createObjectStore(admin ?? (await createClient()));
  const used = new Set<string>();
  async function* files() {
    for (const photo of batch) {
      const object =
        store.backend === "r2"
          ? await fetch(await store.presignGet(zipKey === "hd" ? photo.hdKey : photo.webKey, 120)).then(async (response) =>
              response.ok ? { body: new Uint8Array(await response.arrayBuffer()) } : null,
            )
          : await store.get(zipKey === "hd" ? photo.hdKey : photo.webKey);
      if (!object) continue;
      yield { name: uniqueZipName(`${photo.section}/${photo.name}`, used), data: object.body };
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
  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="galerie-invites-${lot}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
