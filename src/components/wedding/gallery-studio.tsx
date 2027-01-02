"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PRESENTATION,
  lightroomList,
  movePhotos,
  photosInSavedOrder,
  sectionFromPath,
  sortSectionPhotos,
  type GalleryPhoto,
  type GalleryPresentation,
} from "@/lib/domain/gallery-catalog";
import { galleryUploadRejectReason } from "@/lib/domain/gallery-access";
import { readApiJson, tooHeavyMessage } from "@/lib/domain/upload-limits";
import { jpegTakenAt, makeDerivative } from "@/lib/gallery/derivatives";
import { listZipJpegs, readZipJpeg, type ZipJpegRef } from "@/lib/gallery/zip-read";

type Item = { file?: File; zip?: ZipJpegRef; name: string; size: number; section: string; status: "attente" | "envoi" | "ok" | "erreur" };

const QUEUE_KEY = "ringlink-gallery-queue";

async function put(url: string, body: Blob, type: string) {
  const response = await fetch(url, { method: "PUT", headers: { "Content-Type": type }, body });
  if (response.status === 413) throw new Error(tooHeavyMessage(url.startsWith("/api/") ? "4,5 Mo" : "40 Mo"));
  if (!response.ok) {
    const payload = await readApiJson<{ error?: string }>(response);
    throw new Error(payload.error || "Envoi interrompu.");
  }
}

async function putMultipart(file: File, parts: { partNumber: number; url: string }[], partSize: number) {
  const etags: { partNumber: number; etag: string }[] = [];
  for (const part of parts) {
    const start = (part.partNumber - 1) * partSize;
    const chunk = file.slice(start, Math.min(file.size, start + partSize));
    const response = await fetch(part.url, { method: "PUT", body: chunk });
    if (response.status === 413) throw new Error(tooHeavyMessage("40 Mo"));
    if (!response.ok) throw new Error("Envoi interrompu.");
    etags.push({ partNumber: part.partNumber, etag: response.headers.get("ETag") || response.headers.get("etag") || "" });
  }
  return etags;
}

export function GalleryStudio({
  weddingId,
  title,
  weddingDate = null,
  photos,
  photographer,
  couple = false,
  guest = false,
  guestDownload = true,
  guestZip = true,
  guestFavorites = true,
  shareActive = false,
  quotaLabel,
  quotaWarn = false,
  quotaBlocked = false,
  quotaPlan = null,
  downloads,
  coverId,
  guestToken,
  invitePath,
  share,
  presentation,
  facesEnabled = false,
  albumLimit = 60,
  albumValidated = false,
}: {
  weddingId: string;
  title: string;
  weddingDate?: string | null;
  photos: GalleryPhoto[];
  photographer: boolean;
  couple?: boolean;
  guest?: boolean;
  guestDownload?: boolean;
  guestZip?: boolean;
  guestFavorites?: boolean;
  shareActive?: boolean;
  quotaLabel: string;
  quotaWarn?: boolean;
  quotaBlocked?: boolean;
  quotaPlan?: string | null;
  downloads: { at: string; who: string; what: string }[];
  coverId?: string | null;
  guestToken?: string | null;
  invitePath?: string | null;
  share?: { token: string | null; download: boolean; zip: boolean; favorites: boolean; expiresAt: string | null; hasPassword: boolean };
  presentation?: GalleryPresentation;
  facesEnabled?: boolean;
  albumLimit?: number;
  albumValidated?: boolean;
}) {
  const [queue, setQueue] = useState<Item[]>([]);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [items, setItems] = useState(photos);
  const [selected, setSelected] = useState<string[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [importOrder, setImportOrder] = useState<"exif" | "pixieset">("exif");
  const [tab, setTab] = useState<"photos" | "presentation" | "partage" | "bulles">("photos");
  const holdTimer = useRef<number | null>(null);
  const [sectionFilter, setSectionFilter] = useState<string | null>(null);
  const [favorites, setFavorites] = useState(() => new Set(photos.filter((photo) => photo.favorite).map((photo) => photo.id)));
  const [cover, setCover] = useState<string | null>(coverId ?? photos[0]?.id ?? null);
  const [look, setLook] = useState<GalleryPresentation>(presentation ?? DEFAULT_PRESENTATION);
  const [newSection, setNewSection] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [shareState, setShareState] = useState(share);
  const downloadClosedLabel = shareState?.download ? "Téléchargement ouvert" : "Téléchargement fermé";
  const ordered = useMemo(() => {
    const list = photosInSavedOrder(items);
    return sectionFilter ? list.filter((photo) => photo.section === sectionFilter) : list;
  }, [items, sectionFilter]);
  const sections = useMemo(() => [...new Set(items.map((photo) => photo.section))], [items]);
  const canDownload = photographer || ((couple || guest) && guestDownload);
  const canZip = photographer || ((couple || guest) && guestZip);
  const names = title.split(" & ");
  const media = (id: string, variant: "thumb" | "web" | "hd", download = false) => {
    const photo = items.find((item) => item.id === id);
    if (!download && variant === "thumb" && photo?.thumbUrl) return photo.thumbUrl;
    if (!download && variant === "web" && photo?.webUrl) return photo.webUrl;
    const params = new URLSearchParams({ mariage: weddingId, v: variant });
    if (guestToken) params.set("invite", guestToken);
    if (download) params.set("download", "1");
    return `/api/galerie/photo/${id}?${params.toString()}`;
  };

  async function run(items: Item[]) {
    setBusy(true);
    setError(null);
    const pending = items.filter((item) => item.status !== "ok");
    const workers = Array.from({ length: 4 }, async () => {
      while (pending.length) {
        const item = pending.shift();
        if (!item) return;
        item.status = "envoi";
        setQueue([...items]);
        try {
          let lastError: unknown;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
              if (!item.file && item.zip && zipFile) {
                const bytes = await readZipJpeg(zipFile, item.zip);
                item.file = new File([bytes as BlobPart], item.name, { type: "image/jpeg" });
                item.size = item.file.size;
              }
              if (!item.file) throw new Error("Photo illisible.");
              const presign = await fetch("/api/galerie/presign", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  weddingId,
                  name: item.file.name,
                  size: item.file.size,
                  type: item.file.type || "image/jpeg",
                  section: item.section,
                }),
              });
              const payload = await readApiJson<{
                duplicate?: boolean;
                id?: string;
                hd?: { url: string };
                thumb?: { url: string };
                web?: { url: string };
                multipart?: { key: string; uploadId: string; partSize: number; parts: { partNumber: number; url: string }[] } | null;
                error?: string;
              }>(presign);
              if (payload.duplicate) {
                item.status = "ok";
                setDone((value) => value + 1);
                lastError = null;
                break;
              }
              if (!payload.id || !payload.thumb || !payload.web) throw new Error(payload.error || "Envoi impossible.");
              const thumb = await makeDerivative(item.file, 400);
              const web = await makeDerivative(item.file, 2048);
              const photo = item.file;
              let multipart: { key: string; uploadId: string; parts: { partNumber: number; etag: string }[] } | undefined;
              if (payload.multipart) {
                const parts = await putMultipart(photo, payload.multipart.parts, payload.multipart.partSize);
                multipart = { key: payload.multipart.key, uploadId: payload.multipart.uploadId, parts };
              } else if (payload.hd) {
                await put(payload.hd.url, photo, photo.type || "image/jpeg");
              } else {
                throw new Error("Envoi impossible.");
              }
              await put(payload.thumb.url, thumb, "image/jpeg");
              await put(payload.web.url, web, "image/jpeg");
              const takenAt = await jpegTakenAt(photo);
              const complete = await fetch("/api/galerie/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  weddingId,
                  id: payload.id,
                  name: photo.name,
                  size: photo.size,
                  section: item.section,
                  takenAt,
                  importOrder,
                  multipart,
                }),
              });
              if (!complete.ok) throw new Error("La photo n'a pas été enregistrée.");
              item.file = undefined;
              item.status = "ok";
              setDone((value) => value + 1);
              lastError = null;
              break;
            } catch (caught) {
              lastError = caught;
            }
          }
          if (lastError) throw lastError;
        } catch (caught) {
          item.status = "erreur";
          setError(caught instanceof Error ? caught.message : "Envoi interrompu. Relancez pour reprendre.");
        }
        setQueue([...items]);
        window.localStorage.setItem(
          `${QUEUE_KEY}:${weddingId}`,
          JSON.stringify(items.map((entry) => ({ name: entry.name, size: entry.size, section: entry.section, status: entry.status }))),
        );
      }
    });
    await Promise.all(workers);
    setBusy(false);
    if (items.every((item) => item.status === "ok")) {
      window.localStorage.removeItem(`${QUEUE_KEY}:${weddingId}`);
      window.location.reload();
    }
  }

  function takeFiles(list: FileList | null, fromFolder = false) {
    if (quotaBlocked) return;
    const files = list ? Array.from(list) : [];
    const rejected = files.map((file) => galleryUploadRejectReason(file)).filter((reason): reason is string => Boolean(reason));
    setError(rejected.length > 0 ? rejected.join(" ") : null);
    const items = files
      .filter((file) => !galleryUploadRejectReason(file))
      .map((file) => ({
        file,
        name: file.name,
        size: file.size,
        section: fromFolder ? sectionFromPath((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name) : "Galerie",
        status: "attente" as const,
      }));
    setZipFile(null);
    setImportOrder("exif");
    setQueue(items);
    setDone(0);
  }

  async function takeZip(file: File | undefined) {
    if (!file || quotaBlocked) return;
    if (file.size > 40 * 1024 * 1024 && !/\.zip$/i.test(file.name)) {
      setError(tooHeavyMessage("40 Mo"));
      return;
    }
    setError(null);
    const entries = await listZipJpegs(file);
    setZipFile(file);
    setImportOrder("pixieset");
    setQueue(
      entries.map((entry) => ({
        zip: entry,
        name: entry.name,
        size: entry.uncompressed || entry.compressed,
        section: sectionFromPath(entry.path),
        status: "attente" as const,
      })),
    );
    setDone(0);
  }

  async function saveShare(patch: Record<string, unknown>) {
    const response = await fetch("/api/galerie/reglages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weddingId, ...patch }),
    });
    if (!response.ok) return;
    const payload = (await response.json()) as {
      guestToken: string | null;
      guestDownload: boolean;
      guestZip: boolean;
      guestFavorites: boolean;
      expiresAt: string | null;
      hasPassword: boolean;
    };
    setShareState({
      token: payload.guestToken,
      download: payload.guestDownload,
      zip: payload.guestZip,
      favorites: payload.guestFavorites,
      expiresAt: payload.expiresAt,
      hasPassword: payload.hasPassword,
    });
  }

  const current = open === null ? null : ordered[open];
  useEffect(() => {
    if (!current || photographer) return;
    void fetch("/api/galerie/vue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weddingId, id: current.id, invite: guestToken ?? undefined }),
    });
  }, [current, photographer, weddingId, guestToken]);
  const zipHref = guestToken
    ? `/api/galerie/invite?token=${encodeURIComponent(guestToken)}${sectionFilter ? `&section=${encodeURIComponent(sectionFilter)}` : ""}`
    : `/api/mariage/${weddingId}/galerie${sectionFilter ? `?section=${encodeURIComponent(sectionFilter)}` : ""}`;
  const coverPhoto = items.find((photo) => photo.id === cover) ?? items[0];

  async function persistOrder(next: GalleryPhoto[], section: string, ids: string[], beforeId: string | null, sort?: "exif" | "name" | "reverse") {
    setItems(next);
    await fetch("/api/galerie/ordre", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sort ? { weddingId, section, sort } : { weddingId, section, ids, beforeId }),
    });
  }

  function deletePhoto(photoId: string) {
    if (!window.confirm("Supprimer cette photo ? L’original, la version web et la miniature seront effacés.")) return;
    void fetch(`/api/galerie/photo/${photoId}?mariage=${encodeURIComponent(weddingId)}`, { method: "DELETE" }).then((response) => {
      if (!response.ok) return;
      setItems((currentItems) => currentItems.filter((item) => item.id !== photoId));
      if (cover === photoId) setCover(items.find((item) => item.id !== photoId)?.id ?? null);
      setMenuId(null);
    });
  }

  function toggleFavorite(photoId: string) {
    if (albumValidated) return;
    setFavorites((currentSet) => {
      const next = new Set(currentSet);
      if (next.has(photoId)) next.delete(photoId);
      else if (albumLimit > 0 && next.size >= albumLimit) return currentSet;
      else next.add(photoId);
      void fetch("/api/galerie/favori", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weddingId, id: photoId, favorite: next.has(photoId) }),
      });
      return next;
    });
  }

  function photoSections() {
    return sections.map((section) => {
      const group = ordered.filter((photo) => photo.section === section);
      if (group.length === 0) return null;
      return (
        <section key={section}>
          <div className="galerie-section-title">
            <h2>{section}</h2>
            <span>{group.length} photo{group.length > 1 ? "s" : ""}</span>
          </div>
          <div className={`grid grid-${look.grid}`}>
            {group.map((photo) => {
              const index = ordered.findIndex((item) => item.id === photo.id);
              return (
                <figure
                  key={photo.id}
                  className={`shot${selected.includes(photo.id) ? " on" : ""}`}
                  draggable={photographer}
                  onDragStart={() => setDragId(photo.id)}
                  onDragOver={(event) => {
                    if (photographer) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (!photographer || !dragId) return;
                    const ids = selected.includes(dragId) ? selected : [dragId];
                    void persistOrder(movePhotos(items, ids, photo.section, photo.id), photo.section, ids, photo.id);
                    setDragId(null);
                  }}
                >
                  <button
                    type="button"
                    className="shot-open"
                    aria-label={`Ouvrir ${photo.name}`}
                    onPointerDown={() => {
                      if (!photographer) return;
                      holdTimer.current = window.setTimeout(() => {
                        setMenuId(photo.id);
                        setSelected((current) => (current.includes(photo.id) ? current : [...current, photo.id]));
                      }, 450);
                    }}
                    onPointerUp={() => {
                      if (holdTimer.current) window.clearTimeout(holdTimer.current);
                    }}
                    onClick={(event) => {
                      if (photographer && (event.metaKey || event.ctrlKey || selected.length > 0)) {
                        setSelected((current) => (current.includes(photo.id) ? current.filter((id) => id !== photo.id) : [...current, photo.id]));
                        return;
                      }
                      setOpen(index);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={media(photo.id, "thumb")} alt="" loading="lazy" />
                  </button>
                  {couple && guestFavorites !== false ? (
                    <button
                      type="button"
                      className="shot-heart"
                      aria-pressed={favorites.has(photo.id)}
                      aria-label={favorites.has(photo.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                      onClick={() => toggleFavorite(photo.id)}
                    >
                      {favorites.has(photo.id) ? "♥" : "♡"}
                    </button>
                  ) : null}
                  {photographer ? (
                    <figcaption className="shot-actions">
                      <button
                        type="button"
                        onClick={() => {
                          setCover(photo.id);
                          void saveShare({ coverId: photo.id });
                        }}
                      >
                        {cover === photo.id ? "Couverture" : "Définir en couverture"}
                      </button>
                      <button type="button" onClick={() => deletePhoto(photo.id)}>
                        Supprimer
                      </button>
                    </figcaption>
                  ) : null}
                  {photographer ? (
                    <button
                      type="button"
                      className="shot-more"
                      aria-label={`Actions pour ${photo.name}`}
                      aria-expanded={menuId === photo.id}
                      onClick={() => setMenuId((current) => (current === photo.id ? null : photo.id))}
                    >
                      ···
                    </button>
                  ) : null}
                  {photographer && menuId === photo.id ? (
                    <div className="shot-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setCover(photo.id);
                          void saveShare({ coverId: photo.id });
                          setMenuId(null);
                        }}
                      >
                        {cover === photo.id ? "Couverture" : "Définir en couverture"}
                      </button>
                      <button type="button" role="menuitem" onClick={() => deletePhoto(photo.id)}>
                        Supprimer
                      </button>
                    </div>
                  ) : null}
                </figure>
              );
            })}
          </div>
        </section>
      );
    });
  }

  return (
    <div className={`mq-livraisons galerie-theme-${look.theme} galerie-font-${look.font}${photographer ? "" : " galerie-public"}`}>
      <div className="wrap galerie-wrap">
        {photographer ? (
        <header className="top">
          <Link className="logo" href="/livraisons">
            RINGLINK
          </Link>
        </header>
        ) : null}
        {photographer ? (
          <div className="head">
            <div>
              <p className="fine">{shareActive ? "Accessible par lien" : "Galerie privée · connexion obligatoire"}</p>
              <h1>{title}</h1>
              {quotaLabel ? <p className="fine">{quotaLabel}</p> : null}
              {quotaWarn && !quotaBlocked ? (
                <p className="fine">Vous avez utilisé au moins 80 % du stockage galerie de votre offre.</p>
              ) : null}
              {quotaBlocked ? (
                <p>
                  Les nouveaux envois sont bloqués. Aucune photo n&apos;est supprimée automatiquement.{" "}
                  {quotaPlan === "studio" ? (
                    "Vous pouvez supprimer des photos de votre choix."
                  ) : (
                    <Link href="/tarifs">Passer à une offre supérieure</Link>
                  )}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
        {!photographer && (coverPhoto || look.cover === "minimal") ? (
          <div className={`galerie-cover cover-${look.cover}`}>
            {look.cover !== "minimal" && coverPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media(coverPhoto.id, "web")} alt="" />
            ) : null}
            <header className="galerie-hero-top">
              <Link className="logo" href={guest ? invitePath || "/" : `/mariage/${weddingId}`}>
                RINGLINK
              </Link>
              <span>{couple ? "Espace privé du couple" : "Galerie"}</span>
            </header>
            <div className="galerie-cover-copy">
              <p className="galerie-cover-kicker">Notre mariage</p>
              <h1 className="galerie-cover-title">
                {names.length === 2 ? (
                  <>
                    <span>{names[0]}</span>
                    <em> & </em>
                    <span>{names[1]}</span>
                  </>
                ) : (
                  title
                )}
              </h1>
              {weddingDate ? <p className="galerie-cover-date">{weddingDate}</p> : null}
            </div>
          </div>
        ) : null}
        {guest ? (
          <p className="fine">
            {facesEnabled ? <Link href={`/galerie/${encodeURIComponent(guestToken ?? "")}/invitation`}>Retrouver mes photos</Link> : null}
          </p>
        ) : null}
        {couple && invitePath ? (
          <p className="fine">
            <Link href={invitePath}>Inviter les invités à trouver leurs photos</Link>
          </p>
        ) : null}
        {photographer ? (
          <div className="galerie-toolbar">
            {(
              [
                ["photos", "Photos"],
                ["presentation", "Présentation"],
                ["partage", "Partage"],
                ...(facesEnabled ? ([["bulles", "Bulles"]] as const) : []),
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
        ) : null}
        {photographer && tab === "photos" && (queue.length > 0 || error) ? (
          <div className="upload galerie-upload galerie-upload-inline">
            {zipFile && queue.length > 0 ? (
              <table className="galerie-check">
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Section</th>
                    <th>État</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item) => (
                    <tr key={`${item.section}-${item.name}-${item.size}`}>
                      <td>{item.name}</td>
                      <td>{item.section}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            {queue.length > 0 ? (
              <>
                <p>
                  {done} / {queue.length} · {Math.round((done / queue.length) * 100)} %
                </p>
                <div className="galerie-bar">
                  <span style={{ width: `${(done / Math.max(queue.length, 1)) * 100}%` }} />
                </div>
                <button type="button" className="galerie-btn" disabled={busy} onClick={() => run(queue)}>
                  {busy ? "Envoi en cours" : queue.some((item) => item.status === "erreur") ? "Reprendre l'envoi" : `Envoyer ${queue.length} photo${queue.length > 1 ? "s" : ""}`}
                </button>
              </>
            ) : null}
            {error ? <p>{error}</p> : null}
          </div>
        ) : null}
        {photographer && tab === "partage" ? (
          <section className="share-layout">
            <div className="share-settings">
              <div className="share-setting share-private">
                <h3>Lien privé du couple</h3>
                <p>Accessible uniquement aux personnes qui disposent de ce lien.</p>
                <div className="share-linkbox">
                  <input
                    aria-label="Lien privé"
                    readOnly
                    value={shareState?.token ? `${typeof window === "undefined" ? "" : window.location.origin}/galerie/${shareState.token}` : ""}
                    placeholder="Aucun lien pour le moment"
                  />
                  <button type="button" className="galerie-btn" onClick={() => void saveShare({ rotateToken: true })}>
                    {shareState?.token ? "Renouveler" : "Créer le lien"}
                  </button>
                  {shareState?.token ? (
                    <button
                      type="button"
                      className="galerie-btn"
                      onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/galerie/${shareState.token}`)}
                    >
                      Copier
                    </button>
                  ) : null}
                </div>
                {shareState?.token ? (
                  <p className="fine">
                    <a href={`/galerie/${shareState.token}`}>Ouvrir le lien</a>
                    {" · "}
                    <a href={`/galerie/${shareState.token}/invitation`}>Lien d’invitation des invités</a>
                  </p>
                ) : null}
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-password">
                  <h3>Mot de passe <span>· facultatif</span></h3>
                  <p>Demander un mot de passe pour ouvrir la galerie.</p>
                </label>
                <input
                  id="gallery-password"
                  type="password"
                  placeholder={shareState?.hasPassword ? "Mot de passe enregistré" : "Facultatif"}
                  onBlur={(event) => {
                    if (event.target.value) void saveShare({ password: event.target.value });
                  }}
                />
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-expiry">
                  <h3>Date d’expiration</h3>
                  <p>Après cette date, le lien ne sera plus accessible.</p>
                </label>
                <input
                  id="gallery-expiry"
                  inputMode="numeric"
                  placeholder="jj/mm/aaaa"
                  defaultValue={shareState?.expiresAt ? shareState.expiresAt.slice(8, 10) + "/" + shareState.expiresAt.slice(5, 7) + "/" + shareState.expiresAt.slice(0, 4) : ""}
                  onBlur={(event) => {
                    const raw = event.target.value.trim();
                    if (!raw) {
                      void saveShare({ expiresAt: null });
                      return;
                    }
                    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
                    if (match) void saveShare({ expiresAt: `${match[3]}-${match[2]}-${match[1]}T23:59:59.000Z` });
                  }}
                />
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-hd">
                  <h3>Téléchargement en HD</h3>
                  <p>{downloadClosedLabel}</p>
                </label>
                <label className="share-switch">
                  <input
                    id="gallery-hd"
                    type="checkbox"
                    role="switch"
                    checked={Boolean(shareState?.download)}
                    onChange={(event) => void saveShare({ guestDownload: event.target.checked })}
                  />
                  <span />
                </label>
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-album-limit">
                  <h3>Limite de favoris album</h3>
                  <p>Nombre maximum de photos que le couple peut retenir pour l&apos;album.</p>
                </label>
                <input
                  id="gallery-album-limit"
                  type="number"
                  min={1}
                  max={500}
                  defaultValue={albumLimit}
                  onBlur={(event) => {
                    const limit = Number(event.target.value);
                    void fetch("/api/galerie/album-limite", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ weddingId, limit }),
                    });
                  }}
                />
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-fav">
                  <h3>Favoris</h3>
                  <p>Permettre au couple de marquer les photos qu’il préfère.</p>
                </label>
                <label className="share-switch">
                  <input
                    id="gallery-fav"
                    type="checkbox"
                    role="switch"
                    checked={shareState?.favorites !== false}
                    onChange={(event) => void saveShare({ guestFavorites: event.target.checked })}
                  />
                  <span />
                </label>
              </div>
              <div className="share-setting">
                <label htmlFor="gallery-zip">
                  <h3>Téléchargement en ZIP</h3>
                  <p>Permettre de récupérer toutes les photos dans une seule archive.</p>
                </label>
                <label className="share-switch">
                  <input
                    id="gallery-zip"
                    type="checkbox"
                    role="switch"
                    checked={Boolean(shareState?.zip)}
                    onChange={(event) => void saveShare({ guestZip: event.target.checked })}
                  />
                  <span />
                </label>
              </div>
            </div>
            {coverPhoto ? (
              <aside className="galerie-share-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={media(coverPhoto.id, "web")} alt="" />
                <h3>{title}</h3>
                {weddingDate ? <p className="fine">{weddingDate}</p> : null}
              </aside>
            ) : null}
          </section>
        ) : null}
        {guest || (photographer && tab !== "photos") ? null : (
        <div className="galerie-toolbar">
          <button type="button" className={!sectionFilter ? "on" : ""} onClick={() => setSectionFilter(null)}>
            Tout
          </button>
          {sections.map((section) => (
            <button key={section} type="button" className={sectionFilter === section ? "on" : ""} onClick={() => setSectionFilter(section)}>
              {section}
            </button>
          ))}
          {photographer ? (
            <form
              className="galerie-section-add"
              onSubmit={(event) => {
                event.preventDefault();
                const name = newSection.trim();
                if (!name) return;
                setSectionFilter(name);
                setNewSection("");
              }}
            >
              <input value={newSection} onChange={(event) => setNewSection(event.target.value)} placeholder="Nouvelle section" aria-label="Nouvelle section" />
              <button type="submit">+ Section</button>
            </form>
          ) : null}
          {photographer && sectionFilter ? (
            <>
              <button type="button" onClick={() => void persistOrder(sortSectionPhotos(items, sectionFilter, "exif"), sectionFilter, [], null, "exif")}>
                Heure de prise de vue
              </button>
              <button type="button" onClick={() => void persistOrder(sortSectionPhotos(items, sectionFilter, "name"), sectionFilter, [], null, "name")}>
                Nom
              </button>
              <button type="button" onClick={() => void persistOrder(sortSectionPhotos(items, sectionFilter, "reverse"), sectionFilter, [], null, "reverse")}>
                Inverser
              </button>
            </>
          ) : null}
        </div>
        )}
        {photographer && selected.length > 0 ? (
          <div className="galerie-actions">
            <span>{selected.length} photo{selected.length > 1 ? "s" : ""} sélectionnée{selected.length > 1 ? "s" : ""}</span>
            {sections.map((section) => (
              <button
                key={section}
                type="button"
                className="galerie-btn"
                onClick={() => void persistOrder(movePhotos(items, selected, section, null), section, selected, null)}
              >
                Déplacer vers {section}
              </button>
            ))}
          </div>
        ) : null}
        {photographer && tab === "photos" ? (
          <div className="gallery-layout">
            <div className="vendor-main">{photoSections()}</div>
            <aside className="vendor-side">
              {coverPhoto ? (
                <section className="galerie-cover-panel">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={media(coverPhoto.id, "thumb")} alt="" />
                  <p>Photo de couverture</p>
                </section>
              ) : null}
              <div
                className="galerie-drop"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  takeFiles(event.dataTransfer.files);
                }}
              >
                <h3>Déposer des photos</h3>
                <p>Glissez-les ici ou choisissez des fichiers. JPG, PNG. Taille max : 40 Mo.</p>
                <label className="galerie-btn">
                  Choisir des photos
                  <input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple hidden disabled={quotaBlocked} onChange={(event) => takeFiles(event.target.files)} />
                </label>
                <label className="galerie-btn">
                  Dossier local
                  <input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple hidden disabled={quotaBlocked} {...{ webkitdirectory: "", directory: "" }} onChange={(event) => takeFiles(event.target.files, true)} />
                </label>
                <label className="galerie-btn">
                  Export Pixieset
                  <input type="file" accept=".zip,application/zip" hidden disabled={quotaBlocked} onChange={(event) => void takeZip(event.target.files?.[0])} />
                </label>
              </div>
              <p className="fine">L’ordre se règle par glisser-déposer.</p>
            </aside>
          </div>
        ) : null}
        {!photographer ? photoSections() : null}
        {!guest && (!photographer || tab === "photos") ? (
          <p>
            {favorites.size} / {albumLimit} favori{albumLimit > 1 ? "s" : ""} pour l&apos;album
            {couple ? (
              <>
                {" · "}
                <Link href={`/mariage/${weddingId}/selection`}>Voir et valider la sélection</Link>
              </>
            ) : null}
          </p>
        ) : null}
        {(canDownload || canZip) && (!photographer || tab === "photos") ? (
          <div className="galerie-actions">
            {canZip ? (
            <a className="galerie-btn" href={zipHref}>
              Télécharger {sectionFilter ?? "la galerie"}
            </a>
            ) : null}
            {!guest && canDownload ? (
              <a
                className="galerie-btn"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(lightroomList(photos.map((photo) => ({ ...photo, favorite: favorites.has(photo.id) }))))}`}
                download="selection-lightroom.txt"
              >
                Export Lightroom
              </a>
            ) : null}
          </div>
        ) : guest ? (
          <p className="fine">Téléchargement fermé</p>
        ) : null}
        {photographer && tab === "presentation" ? (
          <section className="galerie-share pres-layout">
            <h2>Présentation</h2>
            <fieldset>
              <legend>Couverture</legend>
              {(
                [
                  ["center", "Plein écran centré"],
                  ["left", "Titre en bas à gauche"],
                  ["split", "Image et texte côte à côte"],
                  ["minimal", "Minimal sans photo"],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="cover-style"
                    checked={look.cover === value}
                    onChange={() => {
                      const next = { ...look, cover: value };
                      setLook(next);
                      void saveShare({ presentation: next });
                    }}
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Disposition des photos</legend>
              {(
                [
                  ["mosaique", "Mosaïque"],
                  ["colonnes", "Colonnes"],
                  ["rangees", "Rangées"],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="grid"
                    checked={look.grid === value}
                    onChange={() => {
                      const next = { ...look, grid: value };
                      setLook(next);
                      void saveShare({ presentation: next });
                    }}
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Police du titre</legend>
              {(
                [
                  ["cormorant", "Cormorant Garamond"],
                  ["playfair", "Playfair Display"],
                  ["jost", "Jost"],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="font"
                    checked={look.font === value}
                    onChange={() => {
                      const next = { ...look, font: value };
                      setLook(next);
                      void saveShare({ presentation: next });
                    }}
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Thème</legend>
              {(
                [
                  ["clair", "Clair"],
                  ["sombre", "Sombre"],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="theme"
                    checked={look.theme === value}
                    onChange={() => {
                      const next = { ...look, theme: value };
                      setLook(next);
                      void saveShare({ presentation: next });
                    }}
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <div className={`galerie-cover cover-${look.cover} pres-preview`}>
              {look.cover !== "minimal" && coverPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={media(coverPhoto.id, "web")} alt="" />
              ) : null}
              <h1 className="galerie-cover-title">{title}</h1>
            </div>
            <p className="fine">Aperçu en direct</p>
            <button
              type="button"
              className="galerie-btn"
              onClick={() => void saveShare({ presentation: look })}
            >
              Enregistrer la présentation
            </button>
          </section>
        ) : null}
        {photographer && tab === "bulles" ? (
          <section className="galerie-share">
            <h2>Bulles visage</h2>
            <p className="fine">L&apos;analyse reste fermée. Le consentement et la désignation manuelle se préparent ici, sans calcul de gabarit.</p>
            <p className="fine">Moins de 15 ans : accord de l&apos;enfant et d&apos;un parent. Preuves conservées 5 ans. Données effacées à la livraison, et au plus tard 90 jours après l&apos;activation. Journal d&apos;accès conservé 6 mois. Accord de responsabilité conjointe à l&apos;activation. Sous-traitant dans l&apos;Union européenne.</p>
            <button
              type="button"
              className="galerie-btn"
              onClick={() =>
                void fetch("/api/galerie/bulles", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ weddingId, joint: true }),
                })
              }
            >
              Accepter la responsabilité conjointe
            </button>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void fetch("/api/galerie/bulles", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    weddingId,
                    consent: {
                      name: String(form.get("name") ?? ""),
                      underFifteen: form.get("under") === "on",
                      person: form.get("person") === "on",
                      parent: form.get("parent") === "on",
                    },
                  }),
                });
              }}
            >
              <input name="name" placeholder="Prénom de la personne" aria-label="Prénom de la personne" />
              <label>
                <input type="checkbox" name="person" /> Consentement de la personne
              </label>
              <label>
                <input type="checkbox" name="under" /> Moins de 15 ans
              </label>
              <label>
                <input type="checkbox" name="parent" /> Consentement d&apos;un parent
              </label>
              <button className="galerie-btn" type="submit">
                Enregistrer le consentement
              </button>
            </form>
            <p className="fine">Désignez ensuite un visage à la main sur une photo sélectionnée. Aucun gabarit n&apos;est calculé tant que l&apos;analyse est fermée.</p>
          </section>
        ) : null}
        {photographer && tab === "photos" ? (
          <section>
            <h2>Téléchargements</h2>
            {downloads.length === 0 ? <p className="fine">Aucun téléchargement.</p> : null}
            {downloads.slice(0, 20).map((row) => (
              <p key={`${row.at}-${row.what}`} className="fine">
                {row.who} · {row.what}
              </p>
            ))}
          </section>
        ) : null}
      </div>
      {current ? (
        <div className="viewer" onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={media(current.id, "web")}
            alt={current.name}
            onClick={(event) => event.stopPropagation()}
            onTouchStart={(event) => {
              const start = event.changedTouches[0]?.clientX ?? 0;
              const node = event.currentTarget;
              node.ontouchend = (end) => {
                const dx = (end.changedTouches[0]?.clientX ?? start) - start;
                if (dx < -40) setOpen(Math.min(ordered.length - 1, (open ?? 0) + 1));
                if (dx > 40) setOpen(Math.max(0, (open ?? 0) - 1));
              };
            }}
          />
          <div className="galerie-viewer-bar" onClick={(event) => event.stopPropagation()}>
            {photographer || couple || guest ? (
              <>
                <a href={media(current.id, "web", true)}>Télécharger web</a>
                {canDownload ? <a href={media(current.id, "hd", true)}>Télécharger HD</a> : null}
              </>
            ) : null}
            {photographer ? (
              <button
                type="button"
                onClick={() => {
                  setCover(current.id);
                  void saveShare({ coverId: current.id });
                }}
              >
                Couverture
              </button>
            ) : null}
            <button type="button" onClick={() => setOpen(null)}>
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
