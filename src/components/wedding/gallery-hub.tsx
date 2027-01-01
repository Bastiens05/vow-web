"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  title: string;
  date: string;
  count: number;
  status: string;
  thumb: string | null;
};

export function GalleryHub({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [weddingId, setWeddingId] = useState(rows[0]?.id ?? "");

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <div className="head">
          <h1>Galeries</h1>
          <div className="galerie-actions">
            <button type="button" className="galerie-btn" onClick={() => setOpen(true)}>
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
          </div>
          {rows.map((row) => (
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
              <span>{row.date}</span>
              <span>
                {row.count} photo{row.count > 1 ? "s" : ""}
              </span>
              <span>{row.status}</span>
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
              if (weddingId) router.push(`/mariage/${weddingId}/galerie`);
            }}
          >
            <h2 id="new-gallery-title">Nouvelle galerie</h2>
            <p className="fine">Choisissez le mariage auquel ajouter une galerie.</p>
            <label>
              Mariage
              <select value={weddingId} onChange={(event) => setWeddingId(event.target.value)}>
                {rows.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="galerie-actions">
              <button type="submit" className="galerie-btn">
                Ouvrir la galerie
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
