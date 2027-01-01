"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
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
import { jpegTakenAt, makeDerivative } from "@/lib/gallery/derivatives";
import { listZipJpegs, readZipJpeg, type ZipJpegRef } from "@/lib/gallery/zip-read";

type Item = { file?: File; zip?: ZipJpegRef; name: string; size: number; section: string; status: "attente" | "envoi" | "ok" | "erreur" };

const QUEUE_KEY = "ringlink-gallery-queue";

async function put(url: string, body: Blob, type: string) {
  const response = await fetch(url, { method: "PUT", headers: { "Content-Type": type }, body });
  if (!response.ok) throw new Error("Envoi interrompu.");
}

async function putMultipart(file: File, parts: { partNumber: number; url: string }[], partSize: number) {
  const etags: { partNumber: number; etag: string }[] = [];
  for (const part of parts) {
    const start = (part.partNumber - 1) * partSize;
    const chunk = file.slice(start, Math.min(file.size, start + partSize));
    const response = await fetch(part.url, { method: "PUT", body: chunk });
    if (!response.ok) throw new Error("Envoi interrompu.");
    etags.push({ partNumber: part.partNumber, etag: response.headers.get("ETag") || response.headers.get("etag") || "" });
  }
  return etags;
}

export function GalleryStudio({
  weddingId,
  title,
  photos,
  photographer,
  couple = false,
  guest = false,
  guestDownload = true,
  quotaLabel,
  downloads,
  coverId,
  guestToken,
  invitePath,
  share,
  presentation,
}: {
  weddingId: string;
  title: string;
  photos: GalleryPhoto[];
  photographer: boolean;
  couple?: boolean;
  guest?: boolean;
  guestDownload?: boolean;
  quotaLabel: string;
  downloads: { at: string; who: string; what: string }[];
  coverId?: string | null;
  guestToken?: string | null;
  invitePath?: string | null;
  share?: { token: string | null; download: boolean; expiresAt: string | null; hasPassword: boolean };
  presentation?: GalleryPresentation;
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
  const [shareState, setShareState] = useState(share);
  const ordered = useMemo(() => {
    const list = photosInSavedOrder(items);
    return sectionFilter ? list.filter((photo) => photo.section === sectionFilter) : list;
  }, [items, sectionFilter]);
  const sections = useMemo(() => [...new Set(items.map((photo) => photo.section))], [items]);
  const canDownload = photographer || couple || guestDownload;
  const media = (id: string, variant: "thumb" | "web" | "hd", download = false) => {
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
              const payload = (await presign.json()) as {
                duplicate?: boolean;
                id?: string;
                hd?: { url: string };
                thumb?: { url: string };
                web?: { url: string };
                multipart?: { key: string; uploadId: string; partSize: number; parts: { partNumber: number; url: string }[] } | null;
                error?: string;
              };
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
    const files = list ? Array.from(list) : [];
    const items = files
      .filter((file) => file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name))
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
    if (!file) return;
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
    const payload = (await response.json()) as { guestToken: string | null; guestDownload: boolean; expiresAt: string | null; hasPassword: boolean };
    setShareState({ token: payload.guestToken, download: payload.guestDownload, expiresAt: payload.expiresAt, hasPassword: payload.hasPassword });
  }

  const current = open === null ? null : ordered[open];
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

  return (
    <div className={`mq-livraisons galerie-theme-${look.theme} galerie-font-${look.font}`}>
      <div className="wrap galerie-wrap">
        <header className="top">
          <Link className="logo" href={guest ? invitePath || "/" : photographer ? "/livraisons" : `/mariage/${weddingId}`}>
            RINGLINK
          </Link>
        </header>
        {photographer ? (
          <div className="head">
            <div>
              <p className="fine">Galerie privée · connexion obligatoire</p>
              <h1>{title}</h1>
              {quotaLabel ? <p className="fine">{quotaLabel}</p> : null}
            </div>
          </div>
        ) : null}
        {!photographer && (coverPhoto || look.cover === "minimal") ? (
          <div className={`galerie-cover cover-${look.cover}`}>
            {look.cover !== "minimal" && coverPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media(coverPhoto.id, "web")} alt="" />
            ) : null}
            <h1 className="galerie-cover-title">{title}</h1>
          </div>
        ) : null}
        {guest ? (
          <p className="fine">
            <Link href={`/galerie/${encodeURIComponent(guestToken ?? "")}/invitation`}>Retrouver mes photos</Link>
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
                ["bulles", "Bulles"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
        ) : null}
        {photographer && tab === "photos" ? (
          <div className="upload galerie-upload">
            <label>
              Photos JPEG
              <input type="file" accept="image/jpeg,.jpg,.jpeg" multiple onChange={(event) => takeFiles(event.target.files)} />
            </label>
            <label>
              Dossier local
              <input type="file" accept="image/jpeg,.jpg,.jpeg" multiple {...{ webkitdirectory: "", directory: "" }} onChange={(event) => takeFiles(event.target.files, true)} />
            </label>
            <label>
              Export Pixieset · Gallery Download (.zip)
              <input type="file" accept=".zip,application/zip" onChange={(event) => void takeZip(event.target.files?.[0])} />
            </label>
            <p className="fine">Drive reste fermé. Le zip visiteur Pixieset est lu photo par photo, sans charger toute la galerie. JPEG jusqu&apos;à 40 Mo. Les doublons nom + taille sont ignorés. À l&apos;import, l&apos;ordre par défaut suit l&apos;heure de prise de vue. Pixieset garde l&apos;ordre du zip.</p>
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
          <section className="galerie-share share-layout">
            <div>
              <h2>Lien privé du couple</h2>
              <p className="fine">Accessible uniquement aux personnes qui disposent de ce lien.</p>
              <div className="galerie-actions">
                <button type="button" className="galerie-btn" onClick={() => void saveShare({ rotateToken: true })}>
                  {shareState?.token ? "Renouveler le lien" : "Créer le lien"}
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
                {shareState?.token ? (
                  <a className="galerie-btn" href={`/galerie/${shareState.token}`}>
                    Ouvrir le lien
                  </a>
                ) : null}
              </div>
              {shareState?.token ? <p className="fine">{`${typeof window === "undefined" ? "" : window.location.origin}/galerie/${shareState.token}`}</p> : null}
              {shareState?.token ? (
                <p className="fine">
                  <a href={`/galerie/${shareState.token}/invitation`}>Lien d’invitation des invités</a>
                </p>
              ) : null}
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(shareState?.download)}
                  onChange={(event) => void saveShare({ guestDownload: event.target.checked })}
                />{" "}
                Téléchargement en HD
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(shareState?.download)}
                  onChange={(event) => void saveShare({ guestDownload: event.target.checked })}
                />{" "}
                Téléchargement en ZIP
              </label>
              <label>
                Expiration
                <input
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
              </label>
              <label>
                Mot de passe
                <input
                  type="password"
                  placeholder={shareState?.hasPassword ? "Mot de passe enregistré" : "Facultatif"}
                  onBlur={(event) => {
                    if (event.target.value) void saveShare({ password: event.target.value });
                  }}
                />
              </label>
            </div>
            {coverPhoto ? (
              <aside className="galerie-share-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={media(coverPhoto.id, "web")} alt="" />
                <h3>{title}</h3>
              </aside>
            ) : null}
          </section>
        ) : null}
        {photographer && tab === "photos" && coverPhoto ? (
          <aside className="galerie-cover-panel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media(coverPhoto.id, "thumb")} alt="" />
            <p>Photo de couverture</p>
          </aside>
        ) : null}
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
        {(!photographer || tab === "photos") && sections.map((section) => {
          const group = ordered.filter((photo) => photo.section === section);
          if (group.length === 0) return null;
          return (
            <section key={section}>
              <h2>{section}</h2>
              <div className={`grid grid-${look.grid}`}>
                {group.map((photo) => {
                  const index = ordered.findIndex((item) => item.id === photo.id);
                  return (
                    <button
                      key={photo.id}
                      type="button"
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
                      onPointerDown={() => {
                        if (!photographer) return;
                        holdTimer.current = window.setTimeout(() => {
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
                      {photographer ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            setCover(photo.id);
                            void saveShare({ coverId: photo.id });
                          }}
                        >
                          {cover === photo.id ? "Couverture" : "Définir en couverture"}
                        </span>
                      ) : null}
                      {photographer ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (!window.confirm("Supprimer cette photo ? L’original, la version web et la miniature seront effacés.")) return;
                            void fetch(`/api/galerie/photo/${photo.id}?mariage=${encodeURIComponent(weddingId)}`, { method: "DELETE" }).then((response) => {
                              if (!response.ok) return;
                              setItems((currentItems) => currentItems.filter((item) => item.id !== photo.id));
                              if (cover === photo.id) setCover(items.find((item) => item.id !== photo.id)?.id ?? null);
                            });
                          }}
                        >
                          Supprimer
                        </span>
                      ) : null}
                      {!guest ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            setFavorites((currentSet) => {
                              const next = new Set(currentSet);
                              if (next.has(photo.id)) next.delete(photo.id);
                              else next.add(photo.id);
                              void fetch("/api/galerie/favori", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ weddingId, id: photo.id, favorite: next.has(photo.id) }),
                              });
                              return next;
                            });
                          }}
                        >
                          {favorites.has(photo.id) ? "♥" : "♡"}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
        {!guest ? (
          <p>
            {favorites.size} favori{favorites.size > 1 ? "s" : ""}
          </p>
        ) : null}
        {canDownload ? (
          <div className="galerie-actions">
            <a className="galerie-btn" href={zipHref}>
              Télécharger {sectionFilter ?? "la galerie"}
            </a>
            {!guest ? (
              <a
                className="galerie-btn"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(lightroomList(photos.map((photo) => ({ ...photo, favorite: favorites.has(photo.id) }))))}`}
                download="selection-lightroom.txt"
              >
                Export Lightroom
              </a>
            ) : null}
          </div>
        ) : (
          <p className="fine">Le téléchargement est fermé pour les invités.</p>
        )}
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
        {photographer ? (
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
            {canDownload ? (
              <>
                <a href={media(current.id, "web", true)}>Télécharger web</a>
                <a href={media(current.id, "hd", true)}>Télécharger HD</a>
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
