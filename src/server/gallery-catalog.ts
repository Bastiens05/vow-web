import {
  CATALOG_TRACK_PREFIX,
  asCatalog,
  asPresentation,
  emptyCatalog,
  nextSectionPosition,
  sortSectionPhotos,
  galleryQuotaBlockMessage,
  galleryQuotaState,
  type GalleryCatalog,
  type GalleryPhoto,
} from "@/lib/domain/gallery-catalog";
import { galleryQuotaPlan } from "@/lib/domain/plans";

import { cache } from "react";
import type { Json } from "@/lib/database.types";
import { createObjectStore } from "@/lib/gallery-storage";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import type { SessionProfile } from "@/server/session";
import type { SupabaseClient } from "@supabase/supabase-js";

const FAVORITES_KEY = "gallery_favorites";

function missing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist|Could not find/i.test(error.message ?? "");
}

function fromDelivery(row: { id: string; file_name: string; size_bytes: number; storage_path: string; created_at: string }): GalleryPhoto {
  const webKey = row.storage_path;
  const base = webKey.endsWith("/web.jpg") ? webKey.slice(0, -"/web.jpg".length) : webKey;
  const section = row.file_name.includes("/") ? row.file_name.split("/")[0] || "Galerie" : "Galerie";
  const name = row.file_name.includes("/") ? row.file_name.split("/").slice(1).join("/") : row.file_name;
  return {
    id: row.id,
    name,
    size: row.size_bytes,
    section,
    hdKey: webKey.endsWith("/web.jpg") ? `${base}/hd.jpg` : webKey,
    thumbKey: webKey.endsWith("/web.jpg") ? `${base}/thumb.jpg` : webKey,
    webKey,
    takenAt: row.created_at,
    favorite: false,
    position: 0,
  };
}

async function photographerVendorId(supabase: SupabaseClient, weddingId: string): Promise<string | null> {
  const { data } = await supabase.from("deliveries").select("vendor_id").eq("wedding_id", weddingId).limit(1).maybeSingle();
  if (data?.vendor_id) return data.vendor_id;
  const { data: members } = await supabase.from("wedding_members").select("user_id").eq("wedding_id", weddingId).eq("member_role", "vendor");
  const ids = (members ?? []).map((row) => row.user_id);
  if (ids.length === 0) return null;
  const { data: vendor } = await supabase.from("vendor_profiles").select("id").in("user_id", ids).eq("category", "photographer").limit(1).maybeSingle();
  return vendor?.id ?? null;
}

async function readTrackCatalog(supabase: SupabaseClient, weddingId: string): Promise<GalleryCatalog | null> {
  const { data } = await supabase.from("delivery_tracks").select("file_url").eq("wedding_id", weddingId);
  const raw = (data ?? []).map((row) => row.file_url).find((value) => value.startsWith(CATALOG_TRACK_PREFIX));
  if (!raw) return null;
  try {
    return asCatalog(JSON.parse(raw.slice(CATALOG_TRACK_PREFIX.length)));
  } catch {
    return null;
  }
}

async function coupleFavorites(supabase: SupabaseClient, weddingId: string): Promise<string[]> {
  const { data } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
  const facts = data?.facts && typeof data.facts === "object" && !Array.isArray(data.facts) ? (data.facts as Record<string, Json | undefined>) : {};
  const raw = facts[FAVORITES_KEY];
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
}

export async function galleryCatalogExists(weddingId: string, client?: SupabaseClient): Promise<boolean> {
  const supabase = client ?? (await createClient());
  if (await readTrackCatalog(supabase, weddingId)) return true;
  const dedicated = await supabase.from("gallery_photos" as never).select("id").eq("wedding_id", weddingId).limit(1);
  return !dedicated.error && Array.isArray(dedicated.data) && dedicated.data.length > 0;
}

export const loadGalleryCatalog = cache(async (weddingId: string, client?: SupabaseClient): Promise<GalleryCatalog> => {
  const supabase = client ?? (await createClient());
  const [dedicated, downloads, storedTrack] = await Promise.all([
    supabase.from("gallery_photos" as never).select("id, file_name, size_bytes, section, hd_key, thumb_key, web_key, taken_at, favorite, position").eq("wedding_id", weddingId),
    supabase.from("gallery_downloads" as never).select("created_at, actor, detail").eq("wedding_id", weddingId).order("created_at", { ascending: false }),
    readTrackCatalog(supabase, weddingId),
  ]);
  if (!dedicated.error && Array.isArray(dedicated.data) && dedicated.data.length > 0) {
    const catalog = emptyCatalog();
    catalog.photos = (dedicated.data as Record<string, unknown>[]).map((row) => ({
      id: String(row.id),
      name: String(row.file_name),
      size: Number(row.size_bytes ?? 0),
      section: String(row.section ?? "Galerie"),
      hdKey: String(row.hd_key),
      thumbKey: String(row.thumb_key),
      webKey: String(row.web_key),
      takenAt: String(row.taken_at ?? ""),
      favorite: Boolean(row.favorite),
      position: Number(row.position ?? 0),
    }));
    if (!downloads.error && Array.isArray(downloads.data)) {
      catalog.downloads = (downloads.data as Record<string, unknown>[]).map((row) => ({
        at: String(row.created_at),
        who: String(row.actor),
        what: String(row.detail),
      }));
    }
    const stored = storedTrack;
    if (stored) {
      catalog.coverId = stored.coverId;
      catalog.guestToken = stored.guestToken;
      catalog.guestPasswordHash = stored.guestPasswordHash;
      catalog.guestDownload = stored.guestDownload;
      catalog.guestZip = stored.guestZip;
      catalog.guestFavorites = stored.guestFavorites;
      catalog.expiresAt = stored.expiresAt;
      catalog.faces = stored.faces;
      catalog.presentation = asPresentation(stored.presentation);
    }
    return catalog;
  }
  if (dedicated.error && !missing(dedicated.error)) {
    // keep falling back
  }

  const stored = storedTrack ?? emptyCatalog();
  const [{ data: deliveries }, favoriteIds] = await Promise.all([
    supabase.from("deliveries").select("id").eq("wedding_id", weddingId),
    coupleFavorites(supabase, weddingId),
  ]);
  const ids = (deliveries ?? []).map((row) => row.id);
  const { data: files } = ids.length
    ? await supabase.from("delivery_files").select("id, file_name, size_bytes, storage_path, created_at, mime_type").in("delivery_id", ids)
    : { data: [] };
  const delivered = (files ?? []).filter((file) => file.mime_type.startsWith("image/")).map(fromDelivery);
  if (stored.photos.length === 0) stored.photos = delivered;
  else {
    const known = new Set(stored.photos.map((photo) => photo.webKey));
    stored.photos = [...stored.photos, ...delivered.filter((photo) => !known.has(photo.webKey))];
  }
  const favorites = new Set(favoriteIds);
  if (favorites.size > 0) {
    stored.photos = stored.photos.map((photo) => ({ ...photo, favorite: photo.favorite || favorites.has(photo.id) }));
  }
  if (!stored.coverId) stored.coverId = stored.photos[0]?.id ?? null;
  return stored;
});

export async function signGalleryPhotos(photos: GalleryPhoto[], client?: SupabaseClient): Promise<GalleryPhoto[]> {
  if (photos.length === 0) return photos;
  const supabase = client ?? (await createClient());
  const store = createObjectStore(supabase);
  const keys = [...new Set(photos.flatMap((photo) => [photo.thumbKey, photo.webKey]))];
  const signed = new Map<string, string>();
  await Promise.all(
    keys.map(async (key) => {
      try {
        signed.set(key, await store.presignGet(key, 300));
      } catch {
        signed.set(key, "");
      }
    }),
  );
  return photos.map((photo) => ({
    ...photo,
    thumbUrl: signed.get(photo.thumbKey) || undefined,
    webUrl: signed.get(photo.webKey) || undefined,
  }));
}

export async function appendGalleryPhoto(
  weddingId: string,
  photo: GalleryPhoto,
  options: { vendorId: string; importOrder?: "exif" | "pixieset" },
): Promise<GalleryCatalog> {
  const supabase = await createClient();
  const probe = await supabase.from("gallery_photos" as never).select("id").eq("wedding_id", weddingId).limit(1);
  if (!probe.error) {
    await supabase.from("gallery_photos" as never).upsert({
      id: photo.id,
      wedding_id: weddingId,
      file_name: photo.name,
      size_bytes: photo.size,
      section: photo.section,
      hd_key: photo.hdKey,
      thumb_key: photo.thumbKey,
      web_key: photo.webKey,
      taken_at: photo.takenAt,
      favorite: photo.favorite,
      position: photo.position ?? 0,
    } as never);
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const existing = await supabase
      .from("delivery_tracks")
      .select("file_url")
      .eq("wedding_id", weddingId)
      .eq("vendor_id", options.vendorId)
      .maybeSingle();
    const catalog = (await readTrackCatalog(supabase, weddingId)) ?? emptyCatalog();
    if (!catalog.photos.some((item) => item.id === photo.id)) {
      catalog.photos.push({ ...photo, position: photo.position ?? nextSectionPosition(catalog.photos, photo.section) });
      if (options.importOrder !== "pixieset") catalog.photos = sortSectionPhotos(catalog.photos, photo.section, "exif");
    }
    if (!catalog.coverId) catalog.coverId = photo.id;
    const fileUrl = `${CATALOG_TRACK_PREFIX}${JSON.stringify(catalog)}`;
    if (!existing.data) {
      const inserted = await supabase.from("delivery_tracks").insert({
        wedding_id: weddingId,
        vendor_id: options.vendorId,
        promised_on: new Date().toISOString().slice(0, 10),
        note: "",
        file_url: fileUrl,
      });
      if (!inserted.error) return catalog;
      continue;
    }
    const updated = await supabase
      .from("delivery_tracks")
      .update({ file_url: fileUrl })
      .eq("wedding_id", weddingId)
      .eq("vendor_id", options.vendorId)
      .eq("file_url", existing.data.file_url)
      .select("file_url");
    if ((updated.data ?? []).length > 0) return catalog;
  }
  throw new Error("Le catalogue n'a pas pu être enregistré.");
}

export async function saveGalleryCatalog(
  weddingId: string,
  catalog: GalleryCatalog,
  options?: { vendorId?: string | null; coupleFavoritesOnly?: boolean; client?: SupabaseClient },
): Promise<void> {
  const supabase = options?.client ?? (await createClient());
  if (options?.coupleFavoritesOnly) {
    const { data } = await supabase.from("wedding_profile").select("facts").eq("wedding_id", weddingId).maybeSingle();
    const facts = data?.facts && typeof data.facts === "object" && !Array.isArray(data.facts) ? { ...(data.facts as Record<string, Json | undefined>) } : {};
    facts[FAVORITES_KEY] = catalog.photos.filter((photo) => photo.favorite).map((photo) => photo.id);
    await supabase.from("wedding_profile").upsert({ wedding_id: weddingId, facts: facts as Json, updated_at: new Date().toISOString() });
    const probe = await supabase.from("gallery_photos" as never).select("id").eq("wedding_id", weddingId).limit(1);
    if (!probe.error) {
      for (const photo of catalog.photos) {
        await supabase.from("gallery_photos" as never).update({ favorite: photo.favorite } as never).eq("id", photo.id);
      }
    }
    return;
  }

  const probe = await supabase.from("gallery_photos" as never).select("id").eq("wedding_id", weddingId).limit(1);
  if (!probe.error) {
    for (const photo of catalog.photos) {
      await supabase.from("gallery_photos" as never).upsert({
        id: photo.id,
        wedding_id: weddingId,
        file_name: photo.name,
        size_bytes: photo.size,
        section: photo.section,
        hd_key: photo.hdKey,
        thumb_key: photo.thumbKey,
        web_key: photo.webKey,
        taken_at: photo.takenAt,
        favorite: photo.favorite,
        position: photo.position ?? 0,
      } as never);
    }
  }

  const vendorId = options?.vendorId ?? (await photographerVendorId(supabase, weddingId));
  if (!vendorId) return;
  const fileUrl = `${CATALOG_TRACK_PREFIX}${JSON.stringify(catalog)}`;
  const existing = await supabase.from("delivery_tracks").select("wedding_id, note").eq("wedding_id", weddingId).eq("vendor_id", vendorId).maybeSingle();
  if (existing.data) {
    await supabase.from("delivery_tracks").update({ file_url: fileUrl }).eq("wedding_id", weddingId).eq("vendor_id", vendorId);
  } else {
    await supabase.from("delivery_tracks").insert({
      wedding_id: weddingId,
      vendor_id: vendorId,
      promised_on: new Date().toISOString().slice(0, 10),
      note: "",
      file_url: fileUrl,
    });
  }
}

export async function removeGalleryPhoto(
  weddingId: string,
  photoId: string,
  options?: { vendorId?: string | null },
): Promise<GalleryPhoto | null> {
  const catalog = await loadGalleryCatalog(weddingId);
  const photo = catalog.photos.find((item) => item.id === photoId) ?? null;
  if (!photo) return null;
  catalog.photos = catalog.photos.filter((item) => item.id !== photoId);
  if (catalog.coverId === photoId) catalog.coverId = catalog.photos[0]?.id ?? null;
  const supabase = await createClient();
  await supabase.from("gallery_photos" as never).delete().eq("id", photoId).eq("wedding_id", weddingId);
  await supabase.from("delivery_files").delete().eq("storage_path", photo.webKey);
  await saveGalleryCatalog(weddingId, catalog, { vendorId: options?.vendorId });
  return photo;
}

export async function vendorGalleryUsedBytes(userId: string, client?: SupabaseClient): Promise<number> {
  const weddings = (await listMyWeddings(userId)).filter((wedding) => !wedding.is_demo);
  const ids = weddings.map((wedding) => wedding.id);
  if (ids.length === 0) return 0;
  const supabase = client ?? (await createClient());
  const dedicated = await supabase.from("gallery_photos" as never).select("size_bytes").in("wedding_id", ids);
  if (!dedicated.error && Array.isArray(dedicated.data)) {
    return (dedicated.data as { size_bytes?: number }[]).reduce((sum, row) => sum + Number(row.size_bytes ?? 0), 0);
  }
  let total = 0;
  for (const weddingId of ids) {
    const catalog = await loadGalleryCatalog(weddingId, supabase);
    total += catalog.photos.reduce((sum, photo) => sum + photo.size, 0);
  }
  return total;
}

export async function galleryUploadBlocked(
  session: SessionProfile,
  incomingBytes: number,
): Promise<{ blocked: boolean; warn: boolean; plan: ReturnType<typeof galleryQuotaPlan>; usedBytes: number; message: string | null }> {
  const plan = galleryQuotaPlan(session.billing);
  const usedBytes = await vendorGalleryUsedBytes(session.userId);
  const state = galleryQuotaState(plan, usedBytes, incomingBytes);
  return {
    blocked: state.blocked,
    warn: state.warn,
    plan,
    usedBytes,
    message: state.blocked ? galleryQuotaBlockMessage(plan) : null,
  };
}

export async function recordGalleryDownload(weddingId: string, catalog: GalleryCatalog, who: string, what: string, vendorId?: string | null): Promise<void> {
  catalog.downloads.unshift({ at: new Date().toISOString(), who, what });
  catalog.downloads = catalog.downloads.slice(0, 80);
  const supabase = await createClient();
  const inserted = await supabase.from("gallery_downloads" as never).insert({
    wedding_id: weddingId,
    actor: who,
    detail: what,
  } as never);
  if (inserted.error) {
    await saveGalleryCatalog(weddingId, catalog, { vendorId });
    return;
  }
  await saveGalleryCatalog(weddingId, catalog, { vendorId });
}
