import { PLAN_LIMITS, storageQuotaLabel } from "./plans";

export type GalleryPhoto = {
  id: string;
  name: string;
  size: number;
  section: string;
  hdKey: string;
  thumbKey: string;
  webKey: string;
  takenAt: string;
  favorite: boolean;
  position: number;
  thumbUrl?: string;
  webUrl?: string;
};

export type GalleryDownload = {
  at: string;
  who: string;
  what: string;
};

export type GalleryPresentation = {
  cover: "center" | "left" | "split" | "minimal";
  grid: "mosaique" | "colonnes" | "rangees";
  font: "cormorant" | "playfair" | "jost";
  theme: "clair" | "sombre";
};

export const DEFAULT_PRESENTATION: GalleryPresentation = {
  cover: "center",
  grid: "mosaique",
  font: "cormorant",
  theme: "clair",
};

export function asPresentation(raw: unknown): GalleryPresentation {
  const data = raw && typeof raw === "object" ? (raw as Partial<GalleryPresentation>) : {};
  return {
    cover: data.cover === "left" || data.cover === "split" || data.cover === "minimal" ? data.cover : "center",
    grid: data.grid === "colonnes" || data.grid === "rangees" ? data.grid : "mosaique",
    font: data.font === "playfair" || data.font === "jost" ? data.font : "cormorant",
    theme: data.theme === "sombre" ? "sombre" : "clair",
  };
}

export type GalleryCatalog = {
  coverId: string | null;
  guestToken: string | null;
  guestPasswordHash: string | null;
  guestDownload: boolean;
  guestZip: boolean;
  guestFavorites: boolean;
  expiresAt: string | null;
  photos: GalleryPhoto[];
  downloads: GalleryDownload[];
  presentation: GalleryPresentation;
  faces: {
    jointAcceptedAt: string | null;
    consents: { id: string; name: string; underFifteen: boolean; personAt: string | null; parentAt: string | null }[];
    designations: { id: string; photoId: string; consentId: string; x: number; y: number }[];
  };
};

export function emptyCatalog(): GalleryCatalog {
  return {
    coverId: null,
    guestToken: null,
    guestPasswordHash: null,
    guestDownload: true,
    guestZip: true,
    guestFavorites: true,
    expiresAt: null,
    photos: [],
    downloads: [],
    presentation: { ...DEFAULT_PRESENTATION },
    faces: { jointAcceptedAt: null, consents: [], designations: [] },
  };
}

export function photoKey(name: string, size: number): string {
  return `${baseName(name)}::${size}`;
}

export function baseName(name: string): string {
  const parts = name.split("/").filter(Boolean);
  return (parts[parts.length - 1] ?? name).trim().toLowerCase();
}

export function isDuplicate(catalog: GalleryCatalog, name: string, size: number): boolean {
  const key = photoKey(name, size);
  return catalog.photos.some((photo) => photoKey(photo.name, photo.size) === key);
}

export type GallerySort = "position" | "exif" | "name" | "reverse";

export function sortPhotos(photos: GalleryPhoto[], mode: GallerySort): GalleryPhoto[] {
  const copy = [...photos];
  if (mode === "reverse") return copy.sort((a, b) => b.position - a.position || b.name.localeCompare(a.name, "fr"));
  if (mode === "name") return copy.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  if (mode === "exif") return copy.sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.name.localeCompare(b.name, "fr"));
  return copy.sort((a, b) => a.position - b.position || a.takenAt.localeCompare(b.takenAt) || a.name.localeCompare(b.name, "fr"));
}

export function photosInSavedOrder(photos: GalleryPhoto[]): GalleryPhoto[] {
  return sortPhotos(photos, "position");
}

export function renumberSection(photos: GalleryPhoto[], section: string, orderedIds: string[]): GalleryPhoto[] {
  const rank = new Map(orderedIds.map((id, index) => [id, index]));
  return photos.map((photo) => (photo.section === section && rank.has(photo.id) ? { ...photo, position: rank.get(photo.id) ?? photo.position } : photo));
}

export function sortSectionPhotos(photos: GalleryPhoto[], section: string, mode: Exclude<GallerySort, "position">): GalleryPhoto[] {
  const current = photos.filter((photo) => photo.section === section);
  const ordered = sortPhotos(current, mode).map((photo) => photo.id);
  return renumberSection(photos, section, ordered);
}

export function movePhotos(
  photos: GalleryPhoto[],
  ids: string[],
  targetSection: string,
  beforeId: string | null,
): GalleryPhoto[] {
  const moving = new Set(ids);
  const selected = photos.filter((photo) => moving.has(photo.id));
  if (selected.length === 0) return photos;
  const sourceSections = new Set(selected.map((photo) => photo.section));
  let next = photos.map((photo) => (moving.has(photo.id) ? { ...photo, section: targetSection } : photo));
  const target = photosInSavedOrder(next.filter((photo) => photo.section === targetSection && !moving.has(photo.id)));
  const insertAt = beforeId ? Math.max(0, target.findIndex((photo) => photo.id === beforeId)) : target.length;
  const placed = [...target.slice(0, insertAt), ...selected.map((photo) => ({ ...photo, section: targetSection })), ...target.slice(insertAt)];
  next = renumberSection(next, targetSection, placed.map((photo) => photo.id));
  for (const section of sourceSections) {
    if (section === targetSection) continue;
    const remain = photosInSavedOrder(next.filter((photo) => photo.section === section)).map((photo) => photo.id);
    next = renumberSection(next, section, remain);
  }
  return next;
}

export function nextSectionPosition(photos: GalleryPhoto[], section: string): number {
  return photos.filter((photo) => photo.section === section).reduce((max, photo) => Math.max(max, photo.position), -1) + 1;
}

export function lightroomList(photos: GalleryPhoto[]): string {
  return photos
    .filter((photo) => photo.favorite)
    .map((photo) => photo.name.split("/").pop() || photo.name)
    .join("\n");
}

export function sectionFromPath(path: string): string {
  const parts = path.split("/").filter(Boolean);
  if (parts.length < 2) return "Galerie";
  return parts[parts.length - 2] || "Galerie";
}

export { GALLERY_PHOTO_MAX_BYTES as GALLERY_JPEG_MAX } from "./gallery-access";
export const ZIP_BATCH_BYTES = 2 * 1024 * 1024 * 1024;
export const MULTIPART_THRESHOLD = 8 * 1024 * 1024;
export const MULTIPART_PART_SIZE = 8 * 1024 * 1024;
export const CATALOG_TRACK_PREFIX = "RLPHOTOS:";
export const GALLERY_QUOTA_WARN_RATIO = 0.8;

export function galleryQuotaGb(plan: string | null | undefined): number {
  if (plan === "studio" || plan === "pro" || plan === "essentiel" || plan === "gratuit") {
    return PLAN_LIMITS[plan].storageGb;
  }
  return PLAN_LIMITS.gratuit.storageGb;
}

export function galleryQuotaBytes(plan: string | null | undefined): number {
  return galleryQuotaGb(plan) * 1024 ** 3;
}

export function galleryQuotaState(plan: string | null | undefined, usedBytes: number, incomingBytes = 0) {
  const quotaBytes = galleryQuotaBytes(plan);
  const next = usedBytes + Math.max(0, incomingBytes);
  return {
    quotaGb: galleryQuotaGb(plan),
    quotaBytes,
    usedBytes,
    warn: usedBytes >= quotaBytes * GALLERY_QUOTA_WARN_RATIO,
    blocked: usedBytes >= quotaBytes || next > quotaBytes,
  };
}

export function galleryQuotaLabel(plan: string | null | undefined, usedBytes: number, weddingCount: number): string {
  const used = usedBytes / 1024 ** 3;
  const usedLabel = used < 0.01 && usedBytes > 0 ? `${(usedBytes / 1024 ** 2).toFixed(1)} Mo utilisés` : `${used.toFixed(2)} Go utilisés`;
  const quota = galleryQuotaGb(plan);
  const quotaLabel = storageQuotaLabel(quota);
  const state = galleryQuotaState(plan, usedBytes);
  const free = !plan || plan === "gratuit" ? ` · formule Gratuit, ${weddingCount} mariage${weddingCount > 1 ? "s" : ""} sur 1` : "";
  if (state.blocked) {
    return `${usedLabel} · quota ${quotaLabel}${free} · quota atteint, les nouveaux envois sont bloqués. Aucune photo n'est supprimée.`;
  }
  if (state.warn) {
    return `${usedLabel} · quota ${quotaLabel}${free} · 80 % du stockage galerie est utilisé.`;
  }
  return `${usedLabel} · quota ${quotaLabel}${free}`;
}

export function galleryQuotaBlockMessage(plan: string | null | undefined): string {
  if (plan === "studio") {
    return "Le quota galerie de 1 To est atteint. Les nouveaux envois sont bloqués. Vous pouvez supprimer des photos de votre choix. Aucune photo n'est supprimée automatiquement.";
  }
  return "Le quota galerie de votre offre est atteint. Les nouveaux envois sont bloqués. Passez à une offre supérieure pour continuer. Aucune photo n'est supprimée automatiquement.";
}

export function zipBatches<T extends { size: number }>(items: T[], limit = ZIP_BATCH_BYTES): T[][] {
  const batches: T[][] = [];
  let current: T[] = [];
  let used = 0;
  for (const item of items) {
    if (current.length > 0 && used + item.size > limit) {
      batches.push(current);
      current = [];
      used = 0;
    }
    current.push(item);
    used += item.size;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

export function galleryObjectKeys(input: {
  backend: "r2" | "supabase" | "local";
  vendorId: string;
  weddingId: string;
  userId: string;
  photoId: string;
}): { hdKey: string; webKey: string; thumbKey: string } {
  if (input.backend === "r2") {
    const base = `vendor/${input.vendorId}/wedding/${input.weddingId}`;
    return {
      hdKey: `${base}/original/${input.photoId}.jpg`,
      webKey: `${base}/web/${input.photoId}.jpg`,
      thumbKey: `${base}/thumb/${input.photoId}.jpg`,
    };
  }
  const base = `${input.weddingId}/${input.userId}/${input.photoId}`;
  return { hdKey: `${base}/hd.jpg`, webKey: `${base}/web.jpg`, thumbKey: `${base}/thumb.jpg` };
}

export function asCatalog(raw: unknown): GalleryCatalog {
  const base = emptyCatalog();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<GalleryCatalog> & { guestPassword?: string | null };
  return {
    ...base,
    ...data,
    guestPasswordHash: data.guestPasswordHash ?? null,
    guestDownload: data.guestDownload ?? base.guestDownload,
    guestZip: data.guestZip ?? base.guestZip,
    guestFavorites: data.guestFavorites ?? base.guestFavorites,
    photos: Array.isArray(data.photos)
      ? data.photos.map((photo, index) => ({ ...photo, position: Number.isFinite(photo.position) ? photo.position : index }))
      : [],
    downloads: Array.isArray(data.downloads) ? data.downloads : [],
    presentation: asPresentation(data.presentation),
    faces: data.faces ?? { jointAcceptedAt: null, consents: [], designations: [] },
  };
}
