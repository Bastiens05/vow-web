"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DEFAULT_HERO_SRC, HERO_PHOTO_CAPTION } from "@/lib/domain/hero-photo";
import { READ_ONLY_WRITE_MESSAGE } from "@/lib/domain/read-only";
import { safeFileName } from "@/lib/domain/uploads";
import { messageFromError } from "@/lib/errors";
import { prepareHeroPhoto } from "@/lib/images/prepare-hero-photo";
import { createClient } from "@/lib/supabase/client";
import { restoreDefaultHeroPhoto } from "@/server/actions/vendor";

export function HeroPhotoControl({
  vendorId,
  userId,
  photoSrc,
  photoAlt,
  customHero,
  writesLocked = false,
}: {
  vendorId: string | null;
  userId: string | null;
  photoSrc: string | null;
  photoAlt: string;
  customHero: boolean;
  writesLocked?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const src = photoSrc || DEFAULT_HERO_SRC;
  const canEdit = Boolean(vendorId && userId);

  async function onFile(file: File | undefined) {
    if (!file || !vendorId || !userId) return;
    setError(null);
    if (writesLocked) {
      setError(READ_ONLY_WRITE_MESSAGE);
      return;
    }
    setPending(true);
    const prepared = await prepareHeroPhoto(file);
    if (!prepared.ok) {
      setError(prepared.error);
      setPending(false);
      return;
    }
    const supabase = createClient();
    const path = `${userId}/${crypto.randomUUID()}-${safeFileName(prepared.file.name)}`;
    const uploaded = await supabase.storage.from("vendor-media").upload(path, prepared.file, {
      contentType: prepared.file.type,
      upsert: false,
    });
    if (uploaded.error) {
      setError(messageFromError(uploaded.error));
      setPending(false);
      return;
    }
    const { data: previous } = await supabase
      .from("vendor_photos")
      .select("id, storage_path")
      .eq("vendor_id", vendorId)
      .eq("caption", HERO_PHOTO_CAPTION);
    const inserted = await supabase.from("vendor_photos").insert({
      vendor_id: vendorId,
      storage_path: path,
      caption: HERO_PHOTO_CAPTION,
      sort_order: -1,
    });
    if (inserted.error) {
      await supabase.storage.from("vendor-media").remove([path]);
      setError(messageFromError(inserted.error));
      setPending(false);
      return;
    }
    for (const photo of previous ?? []) {
      await supabase.storage.from("vendor-media").remove([photo.storage_path]);
      await supabase.from("vendor_photos").delete().eq("id", photo.id).eq("vendor_id", vendorId);
    }
    setPending(false);
    router.refresh();
  }

  async function restoreDefault() {
    setError(null);
    if (writesLocked) {
      setError(READ_ONLY_WRITE_MESSAGE);
      return;
    }
    setPending(true);
    const result = await restoreDefaultHeroPhoto();
    setPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mqv-photo">
      <Image src={src} alt={photoAlt} fill sizes="(max-width: 899px) 100vw, 58vw" quality={85} preload />
      {canEdit ? (
        <div className="mqv-photo-actions">
          <input
            ref={inputRef}
            className="mqv-photo-input"
            tabIndex={-1}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={pending}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void onFile(file);
            }}
          />
          <button className="mqv-photo-change" type="button" disabled={pending} onClick={() => inputRef.current?.click()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
              <circle cx="12" cy="13" r="3.2" />
            </svg>
            <span>{pending ? "Envoi…" : "Changer la photo"}</span>
          </button>
          {customHero ? (
            <button className="mqv-photo-reset" type="button" disabled={pending} onClick={() => void restoreDefault()}>
              Revenir à la photo par défaut
            </button>
          ) : null}
          {error ? (
            <p className="mqv-photo-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
