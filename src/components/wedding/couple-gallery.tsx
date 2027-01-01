"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GALLERY_MOMENTS, momentLocked, type GalleryState } from "@/lib/domain/gallery-state";
import { setGuestMoments, toggleGalleryLock } from "@/server/actions/gallery";

type FileItem = { id: string; name: string; href: string; moment: string };

export function CoupleGallery({
  weddingId,
  title,
  weddingDate,
  files,
  state,
  photographerName,
  couple,
}: {
  weddingId: string;
  title: string;
  weddingDate?: string | null;
  files: FileItem[];
  state: GalleryState;
  photographerName: string;
  facesEnabled: boolean;
  couple: boolean;
}) {
  const [section, setSection] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const names = title.split(" & ");
  const cover = files[0] ?? null;
  const sections = useMemo(() => {
    const present = GALLERY_MOMENTS.filter((moment) => files.some((file) => file.moment === moment));
    return present.length > 0 ? present : [...new Set(files.map((file) => file.moment))];
  }, [files]);
  const visible = section ? files.filter((file) => file.moment === section) : files;
  const preparatifsHidden = state.guestMoments["Préparatifs"] === false;

  return (
    <div className="mq-livraisons galerie-public">
      <div className="wrap galerie-wrap">
        <header className="top">
          <Link className="logo" href={couple ? `/mariage/${weddingId}` : "/livraisons"}>
            RINGLINK
          </Link>
        </header>
        <div className={`galerie-cover ${cover ? "cover-center" : "cover-minimal"}`}>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover.href} alt="" />
          ) : null}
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

        <nav className="galerie-toolbar" aria-label="Galerie">
          <button type="button" className={!section && !shareOpen ? "on" : ""} onClick={() => { setSection(null); setShareOpen(false); }}>
            Galerie
          </button>
          {sections.map((moment) => (
            <button key={moment} type="button" className={section === moment ? "on" : ""} onClick={() => { setSection(moment); setShareOpen(false); }}>
              {moment}
            </button>
          ))}
          {couple ? (
            <>
              <Link href={`/mariage/${weddingId}/selection`}>Ma sélection</Link>
              <Link href={`/mariage/${weddingId}/album`}>Album</Link>
            </>
          ) : (
            <button type="button" className={shareOpen ? "on" : ""} onClick={() => setShareOpen((value) => !value)}>
              Partage invités
            </button>
          )}
        </nav>

        {!couple && shareOpen ? (
          <section className="share-layout">
            <form
              className="share-settings"
              action={async (formData) => {
                const moments: Record<string, boolean> = {};
                for (const moment of GALLERY_MOMENTS) moments[moment] = formData.get(moment) === "on";
                await setGuestMoments(weddingId, moments, formData.get("hd") === "on");
              }}
            >
              <div className="share-setting share-private">
                <h3>Lien invités</h3>
                <p>Les invités voient uniquement les sections cochées.</p>
                {preparatifsHidden ? <p className="fine">Préparatifs masqué par défaut (intimité).</p> : null}
              </div>
              {GALLERY_MOMENTS.map((moment) => (
                <div className="share-setting" key={moment}>
                  <label htmlFor={`guest-${moment}`}>
                    <h3>{moment}</h3>
                    <p>Visible sur le lien invités.</p>
                  </label>
                  <label className="share-switch">
                    <input id={`guest-${moment}`} type="checkbox" name={moment} role="switch" defaultChecked={state.guestMoments[moment] !== false} />
                    <span />
                  </label>
                </div>
              ))}
              <div className="share-setting">
                <label htmlFor="guest-hd">
                  <h3>Téléchargement en HD</h3>
                  <p>Permettre de télécharger les photos en haute définition.</p>
                </label>
                <label className="share-switch">
                  <input id="guest-hd" type="checkbox" name="hd" role="switch" defaultChecked={state.guestDownloadHd} />
                  <span />
                </label>
              </div>
              <button className="galerie-btn" type="submit">
                Enregistrer le lien invités
              </button>
            </form>
          </section>
        ) : null}

        {!couple ? (
          <details className="galerie-locks">
            <summary>Sections visibles par les mariés</summary>
            <ul>
              {GALLERY_MOMENTS.map((moment) => {
                const lock = momentLocked(state, moment);
                return (
                  <li key={moment}>
                    <span>{moment}</span>
                    <button
                      type="button"
                      className="galerie-btn"
                      onClick={() => toggleGalleryLock(weddingId, { moment, locked: !lock })}
                    >
                      {lock ? "Verrouillée" : "Visible"}
                    </button>
                  </li>
                );
              })}
            </ul>
            {state.locks.some((lock) => lock.lockedByRole === "photographer") ? (
              <p className="fine">Certaines sections sont masquées par {photographerName}.</p>
            ) : null}
          </details>
        ) : null}

        {visible.length === 0 ? <p className="fine">Aucune photo dans cette galerie.</p> : null}
        {sections
          .filter((moment) => !section || moment === section)
          .map((moment) => {
            const group = visible.filter((file) => file.moment === moment);
            if (group.length === 0) return null;
            return (
              <section key={moment}>
                <div className="galerie-section-title">
                  <h2>{moment}</h2>
                  <span>
                    {group.length} photo{group.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="grid grid-mosaique">
                  {group.map((file) => (
                    <figure key={file.id} className="shot">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={file.href} alt={file.name} />
                    </figure>
                  ))}
                </div>
              </section>
            );
          })}
      </div>
    </div>
  );
}
