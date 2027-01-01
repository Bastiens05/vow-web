import { emptyCatalog, nextSectionPosition, sortSectionPhotos, type GalleryCatalog, type GalleryPhoto } from "./gallery-catalog";

export function appendPhotoToCatalog(
  catalog: GalleryCatalog,
  photo: GalleryPhoto,
  importOrder: "exif" | "pixieset" = "exif",
): GalleryCatalog {
  const next: GalleryCatalog = {
    ...catalog,
    photos: catalog.photos.map((item) => ({ ...item })),
    downloads: [...catalog.downloads],
    faces: catalog.faces ?? emptyCatalog().faces,
  };
  if (!next.photos.some((item) => item.id === photo.id)) {
    next.photos.push({ ...photo, position: photo.position || nextSectionPosition(next.photos, photo.section) });
    if (importOrder !== "pixieset") next.photos = sortSectionPhotos(next.photos, photo.section, "exif");
  }
  if (!next.coverId) next.coverId = photo.id;
  return next;
}

/** Simule trois écritures concurrentes avec comparaison de version. */
export async function appendPhotosConcurrently(photos: GalleryPhoto[]): Promise<GalleryCatalog> {
  let stored = emptyCatalog();
  let version = 0;
  async function write(photo: GalleryPhoto) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const seen = version;
      const snapshot = stored;
      await Promise.resolve();
      const next = appendPhotoToCatalog(snapshot, photo);
      if (version !== seen) continue;
      stored = next;
      version += 1;
      return;
    }
    throw new Error("conflit");
  }
  await Promise.all(photos.map((photo) => write(photo)));
  return stored;
}
