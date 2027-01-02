import { describe, expect, it } from "vitest";
import {
  canAccessPrivateGallery,
  canDownloadFromGallery,
  canZipFromGallery,
  galleryUploadRejectReason,
  galleryExpired,
  guestPasswordMatches,
  parseGuestToken,
} from "./gallery-access";
import {
  asPresentation,
  asCatalog,
  emptyCatalog,
  galleryObjectKeys,
  galleryQuotaGb,
  galleryQuotaLabel,
  galleryQuotaState,
  isDuplicate,
  lightroomList,
  sectionFromPath,
  movePhotos,
  photosInSavedOrder,
  sortPhotos,
  sortSectionPhotos,
  zipBatches,
} from "./gallery-catalog";
import { zipBatchCount, zipStream } from "./zip-stream";
import { zipStore } from "./zip-store";
import { appendPhotosConcurrently } from "./gallery-catalog-cas";
import { createMemoryStore } from "@/lib/gallery-storage/memory-store";
import { r2Configured, r2Endpoint } from "@/lib/gallery-storage/object-store";
import { readZipJpegs } from "@/lib/gallery/zip-read";
import { hashGalleryPassword } from "@/lib/gallery/password";

describe("gallery catalog", () => {
  it("deduplicates by name and size and exports Lightroom names", () => {
    const catalog = emptyCatalog();
    catalog.photos.push({
      id: "1",
      name: "IMG_1.jpg",
      size: 12,
      section: "Cérémonie",
      hdKey: "hd",
      thumbKey: "t",
      webKey: "w",
      takenAt: "2027-06-01",
      favorite: true,
      position: 0,
    });
    expect(isDuplicate(catalog, "img_1.jpg", 12)).toBe(true);
    expect(isDuplicate(catalog, "Cérémonie/IMG_1.jpg", 12)).toBe(true);
    expect(isDuplicate(catalog, "IMG_1.jpg", 13)).toBe(false);
    expect(lightroomList(catalog.photos)).toBe("IMG_1.jpg");
    expect(sectionFromPath("Pixieset/Cérémonie/IMG_1.jpg")).toBe("Cérémonie");
    expect(sortPhotos(catalog.photos, "name")[0]?.name).toBe("IMG_1.jpg");
    const ordered = [
      { ...catalog.photos[0]!, id: "b", name: "b.jpg", takenAt: "2027-06-02T10:00:00", position: 1 },
      { ...catalog.photos[0]!, id: "a", name: "a.jpg", takenAt: "2027-06-02T09:00:00", position: 0 },
    ];
    expect(photosInSavedOrder(ordered).map((photo) => photo.id)).toEqual(["a", "b"]);
    expect(photosInSavedOrder(sortSectionPhotos(ordered, "Cérémonie", "exif")).map((photo) => photo.id)).toEqual(["a", "b"]);
    expect(photosInSavedOrder(sortSectionPhotos(ordered, "Cérémonie", "reverse")).map((photo) => photo.id)).toEqual(["b", "a"]);
    const moved = movePhotos(
      [
        { ...ordered[1]!, section: "Cérémonie" },
        { ...ordered[0]!, section: "Cérémonie" },
        { ...catalog.photos[0]!, id: "c", section: "Soirée", position: 0 },
      ],
      ["a"],
      "Soirée",
      "c",
    );
    expect(photosInSavedOrder(moved.filter((photo) => photo.section === "Soirée")).map((photo) => photo.id)).toEqual(["a", "c"]);
    expect(emptyCatalog().presentation).toEqual({ cover: "center", grid: "mosaique", font: "cormorant", theme: "clair" });
    expect(emptyCatalog().guestDownload).toBe(true);
    expect(emptyCatalog().guestZip).toBe(true);
    expect(emptyCatalog().guestFavorites).toBe(true);
    expect(asCatalog({ guestDownload: false, guestZip: false, guestFavorites: false })).toMatchObject({
      guestDownload: false,
      guestZip: false,
      guestFavorites: false,
    });
    expect(asCatalog({ guestDownload: false, guestZip: true })).toMatchObject({
      guestDownload: false,
      guestZip: true,
    });
    expect(asCatalog({ guestDownload: false })).toMatchObject({
      guestDownload: false,
      guestZip: true,
    });
    expect(asPresentation({ cover: "left", grid: "rangees", font: "jost", theme: "sombre" })).toEqual({
      cover: "left",
      grid: "rangees",
      font: "jost",
      theme: "sombre",
    });
    expect(galleryQuotaGb("pro")).toBe(400);
    expect(galleryQuotaGb("studio")).toBe(1000);
    expect(galleryQuotaGb("gratuit")).toBe(3);
    expect(galleryQuotaGb("essentiel")).toBe(150);
    expect(galleryQuotaLabel("gratuit", 0, 1)).toContain("1 mariage");
    expect(galleryQuotaLabel("essentiel", 0, 1)).toContain("150 Go");
    const essentielQuota = 150 * 1024 ** 3;
    expect(galleryQuotaState("essentiel", essentielQuota * 0.8).warn).toBe(true);
    expect(galleryQuotaState("essentiel", essentielQuota * 0.8).blocked).toBe(false);
    expect(galleryQuotaState("essentiel", essentielQuota).blocked).toBe(true);
    expect(galleryQuotaLabel("essentiel", essentielQuota, 1)).toContain("bloqués");
    expect(galleryQuotaLabel("essentiel", essentielQuota, 1)).toContain("Aucune photo n'est supprimée");
    expect(galleryObjectKeys({ backend: "r2", vendorId: "v1", weddingId: "w1", userId: "u1", photoId: "p1" })).toEqual({
      hdKey: "vendor/v1/wedding/w1/original/p1.jpg",
      webKey: "vendor/v1/wedding/w1/web/p1.jpg",
      thumbKey: "vendor/v1/wedding/w1/thumb/p1.jpg",
    });
  });
});

describe("gallery access", () => {
  it("allows the couple and the photographer only", () => {
    expect(canAccessPrivateGallery({ couple: true, vendorCategory: null })).toBe(true);
    expect(canAccessPrivateGallery({ couple: false, vendorCategory: "photographer" })).toBe(true);
    expect(canAccessPrivateGallery({ couple: false, vendorCategory: "dj" })).toBe(false);
    expect(canAccessPrivateGallery({ couple: false, vendorCategory: "videographer" })).toBe(false);
  });

  it("closes expired guest links and optional downloads", () => {
    expect(galleryExpired("2020-01-01T00:00:00.000Z", Date.parse("2027-01-01"))).toBe(true);
    expect(galleryExpired(null)).toBe(false);
    expect(canDownloadFromGallery({ photographer: false, couple: false, guest: true, guestDownload: false })).toBe(false);
    expect(canDownloadFromGallery({ photographer: false, couple: true, guest: false, guestDownload: false })).toBe(false);
    expect(canDownloadFromGallery({ photographer: true, couple: false, guest: false, guestDownload: false })).toBe(true);
    expect(canZipFromGallery({ photographer: false, couple: true, guest: false, guestZip: false })).toBe(false);
    expect(canZipFromGallery({ photographer: false, couple: true, guest: false, guestZip: true })).toBe(true);
    expect(canZipFromGallery({ photographer: false, couple: false, guest: true, guestZip: true })).toBe(true);
    expect(canDownloadFromGallery({ photographer: false, couple: true, guest: false, guestDownload: true })).toBe(true);
    expect(canZipFromGallery({ photographer: false, couple: true, guest: false, guestZip: false })).toBe(false);
    expect(galleryUploadRejectReason({ name: "photo.heic", size: 1200, type: "image/heic" })).toBe(
      "photo.heic : format non accepté. Formats acceptés : JPG, PNG. Taille max : 40 Mo",
    );
    expect(galleryUploadRejectReason({ name: "lourde.jpg", size: 40 * 1024 * 1024 + 1, type: "image/jpeg" })).toBe(
      "Fichier trop lourd (max 40 Mo)",
    );
    const token = "5f9d0058-8035-4468-b308-72c96c6d8bfe.abcdef0123456789abcd";
    expect(parseGuestToken(token)?.weddingId).toBe("5f9d0058-8035-4468-b308-72c96c6d8bfe");
    const hash = hashGalleryPassword(token, "secret");
    expect(guestPasswordMatches(hash, hashGalleryPassword(token, "secret"))).toBe(true);
    expect(guestPasswordMatches(hash, hashGalleryPassword(token, "autre"))).toBe(false);
  });
});

describe("gallery catalog writes", () => {
  it("keeps each original when three photos are appended in parallel", async () => {
    const photos = [1, 2, 3].map((index) => ({
      id: `p${index}`,
      name: `photo-${index}.jpg`,
      size: 10 + index,
      section: "Cérémonie",
      hdKey: `original/p${index}.jpg`,
      thumbKey: `thumb/p${index}.jpg`,
      webKey: `web/p${index}.jpg`,
      takenAt: `2027-06-01T10:0${index}:00`,
      favorite: false,
      position: index,
    }));
    const catalog = await appendPhotosConcurrently(photos);
    expect(catalog.photos).toHaveLength(3);
    for (const photo of photos) {
      const saved = catalog.photos.find((item) => item.id === photo.id);
      expect(saved?.hdKey).toBe(photo.hdKey);
      expect(saved?.hdKey).not.toBe(saved?.webKey);
    }
  });
});

describe("storage and zip", () => {
  it("falls back when R2 variables are absent and uses the EU endpoint", async () => {
    expect(r2Configured({})).toBe(false);
    expect(r2Configured({ R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "b", R2_SECRET_ACCESS_KEY: "c", R2_BUCKET: "d" })).toBe(false);
    expect(r2Endpoint("abc")).toBe("https://abc.eu.r2.cloudflarestorage.com");
    expect(r2Endpoint("abc", "https://abc.eu.r2.cloudflarestorage.com/")).toBe("https://abc.eu.r2.cloudflarestorage.com");
    expect(
      r2Configured({
        R2_ACCOUNT_ID: "a",
        R2_ENDPOINT: "https://abc.eu.r2.cloudflarestorage.com",
        R2_ACCESS_KEY_ID: "b",
        R2_SECRET_ACCESS_KEY: "c",
        R2_BUCKET: "ringlink-galeries",
      }),
    ).toBe(true);
    const store = createMemoryStore();
    await store.put({ key: "a.jpg", body: new Uint8Array([1, 2]), contentType: "image/jpeg" });
    expect((await store.get("a.jpg"))?.body).toEqual(new Uint8Array([1, 2]));
    expect(await store.list("a")).toEqual(["a.jpg"]);
    expect(await store.presignGet("a.jpg")).toBe("memory://a.jpg");
    await store.delete(["a.jpg"]);
    expect(await store.get("a.jpg")).toBeNull();
  });

  it("streams a zip and splits oversized galleries", async () => {
    const chunks: Uint8Array[] = [];
    async function* files() {
      yield { name: "a.jpg", data: new TextEncoder().encode("hd") };
    }
    for await (const chunk of zipStream(files())) chunks.push(chunk);
    const archive = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
    expect(archive.subarray(0, 2).toString()).toBe("PK");
    expect(archive.includes(Buffer.from("a.jpg"))).toBe(true);
    expect(zipBatchCount([10, 10], 15)).toBe(2);
    expect(zipBatches([{ size: 10 }, { size: 10 }], 15)).toHaveLength(2);
  });

  it("reads a Pixieset zip whose folders are sections", async () => {
    const archive = zipStore([{ name: "Cérémonie/IMG_1.jpg", data: new TextEncoder().encode("jpeg-bytes") }]);
    const copy = archive.buffer.slice(archive.byteOffset, archive.byteOffset + archive.byteLength);
    const files = await readZipJpegs(copy as ArrayBuffer);
    expect(files).toHaveLength(1);
    expect(files[0]?.path).toBe("Cérémonie/IMG_1.jpg");
    expect(sectionFromPath(files[0]?.path ?? "")).toBe("Cérémonie");
    const { listZipJpegs, readZipJpeg } = await import("@/lib/gallery/zip-read");
    const blob = new Blob([copy as BlobPart]);
    const listed = await listZipJpegs(blob);
    expect(listed).toHaveLength(1);
    expect(new TextDecoder().decode(await readZipJpeg(blob, listed[0]!))).toBe("jpeg-bytes");
  });
});
