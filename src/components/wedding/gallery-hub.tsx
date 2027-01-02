"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Row = {
  id: string;
  title: string;
  date: string;
  count: number;
  status: string;
  created: boolean;
  thumb: string | null;
  opens?: number;
  views?: number;
  downloads?: number;
};

export function GalleryHub({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const available = useMemo(() => rows.filter((row) => !row.created), [rows]);
  const [open, setOpen] = useState(false);
  const [weddingId, setWeddingId] = useState(available[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createGallery() {
    if (!weddingId) return;
    setBusy(true);
    setError(null);
    const response = await fetch("/api/galerie/creer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weddingId }),
    });
    const payload = (await response.json().catch(() => ({}))) as { href?: string; error?: string };
    setBusy(false);
    if (!response.ok || !payload.href) {
      setError(payload.error || "La galerie n’a pas pu être créée.");
      return;
    }
    router.push(payload.href);
  }

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <div className="head">
          <h1>Galeries</h1>
          <div className="galerie-actions">
            <button
              type="button"
              className="galerie-btn"
              onClick={() => {
                setWeddingId(available[0]?.id ?? "");
                setError(null);
                setOpen(true);
              }}
            >
              Nouvelle galerie
            </button>
            <Link className="galerie-btn" href="/galerie/import">
              Importer depuis Pixieset
            </Link>
          </div>
        </div>
        <div className="galerie-table" role="table">
          <div className="galerie-table-head" role="row">
            <span>Couple</span>
            <span>Date</span>
            <span>Photos</span>
            <span>Statut</span>
            <span>Ouvertures</span>
            <span>Vues</span>
            <span>Téléchargements</span>
          </div>
          {rows
            .filter((row) => row.created)
            .map((row) => (
              <Link key={row.id} className="galerie-table-row" href={`/mariage/${row.id}/galerie`}>
                <span className="galerie-who">
                  {row.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.thumb} alt="" />
                  ) : (
                    <span className="galerie-thumb-empty" />
                  )}
                  {row.title}
                </span>
                <span data-label="Date">{row.date}</span>
                <span data-label="Photos">
                  {row.count} photo{row.count > 1 ? "s" : ""}
                </span>
                <span data-label="Statut">{row.status}</span>
                <span data-label="Ouvertures">{row.opens ?? 0}</span>
                <span data-label="Vues">{row.views ?? 0}</span>
                <span data-label="Téléchargements">{row.downloads ?? 0}</span>
              </Link>
            ))}
        </div>
        <p className="fine">Photos stockées dans l’Union européenne sur Cloudflare R2</p>
      </div>
      {open ? (
        <div className="galerie-dialog" role="dialog" aria-labelledby="new-gallery-title">
          <form
            className="galerie-share"
            onSubmit={(event) => {
              event.preventDefault();
              void createGallery();
            }}
          >
            <h2 id="new-gallery-title">Nouvelle galerie</h2>
            <p className="fine">Choisissez le mariage auquel ajouter une galerie.</p>
            {available.length === 0 ? (
              <p>Tous les mariages ont déjà une galerie.</p>
            ) : (
              <label>
                Mariage
                <select value={weddingId} onChange={(event) => setWeddingId(event.target.value)}>
                  {available.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {error ? <p>{error}</p> : null}
            <div className="galerie-actions">
              <button type="submit" className="galerie-btn" disabled={busy || available.length === 0}>
                Créer la galerie
              </button>
              <button type="button" className="galerie-btn" onClick={() => setOpen(false)}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
