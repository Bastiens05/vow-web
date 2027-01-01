"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FACE_BUBBLES_NOTE,
  fileLocked,
  lockLabel,
  momentLocked,
  type GalleryState,
} from "@/lib/domain/gallery-state";
import {
  setGuestMoments,
  setVendorShareConsent,
  toggleGalleryLock,
} from "@/server/actions/gallery";

type FileItem = { id: string; name: string; href: string; moment: string };

export function CoupleGallery({
  weddingId,
  title,
  files,
  state,
  photographerName,
  facesEnabled,
  couple,
}: {
  weddingId: string;
  title: string;
  files: FileItem[];
  state: GalleryState;
  photographerName: string;
  facesEnabled: boolean;
  couple: boolean;
}) {
  const [shareOpen, setShareOpen] = useState(false);
  return (
    <div className="mk-page">
      <p className="mk-muted">Galerie privée réservée au couple · connexion obligatoire</p>
      <h1>{title}</h1>
      <div style={{ display: "flex", gap: "0.6rem", marginTop: "1rem", flexWrap: "wrap" }}>
        <button type="button" className="mk-btn-outline" onClick={() => setShareOpen((value) => !value)}>
          Partager aux invités
        </button>
        {couple ? (
          <Link href="/reglages" className="mk-btn-outline">
            Réglages
          </Link>
        ) : null}
        <Link href={`/mariage/${weddingId}/selection`} className="mk-btn-outline">
          Ma sélection
        </Link>
        <Link href={`/mariage/${weddingId}/album`} className="mk-btn-outline">
          Album
        </Link>
      </div>
      {shareOpen ? (
        <form
          className="mk-line"
          style={{ display: "grid", gap: "0.6rem", alignItems: "start" }}
          action={async (formData) => {
            const moments: Record<string, boolean> = {};
            for (const moment of Object.keys(state.guestMoments)) {
              moments[moment] = formData.get(moment) === "on";
            }
            await setGuestMoments(weddingId, moments, formData.get("hd") === "on");
          }}
        >
          {Object.entries(state.guestMoments).map(([moment, open]) => (
            <label key={moment}>
              <input type="checkbox" name={moment} defaultChecked={open} /> {moment}
            </label>
          ))}
          <label>
            <input type="checkbox" name="hd" defaultChecked={state.guestDownloadHd} /> Téléchargement HD
          </label>
          <button className="mk-btn" type="submit">
            Enregistrer le lien invités
          </button>
        </form>
      ) : null}
      {state.locks
        .filter((lock) => lock.moment && lock.lockedByRole === "photographer")
        .map((lock) => (
          <p key={lock.moment} className="mk-muted">
            🔒 {lock.moment} · Verrouillé par {lock.photographerName || photographerName}
          </p>
        ))}
      {facesEnabled ? (
        <p className="mk-muted">Bulles de visages activées pour cette galerie privée.</p>
      ) : (
        <p className="mk-muted">Regroupement par visage désactivé. {FACE_BUBBLES_NOTE}.</p>
      )}
      <div className="mk-photos" style={{ marginTop: "1rem" }}>
        {files.map((file) => {
          const lock = fileLocked(state, file.id, file.moment);
          return (
            <figure key={file.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={file.href} alt={file.name} />
              <figcaption className="mk-chip">{lockLabel(lock) ?? "Privée"}</figcaption>
              <button
                type="button"
                className="mk-chip"
                style={{ left: "auto", right: "0.35rem" }}
                onClick={() =>
                  toggleGalleryLock(weddingId, {
                    fileId: file.id,
                    moment: file.moment,
                    locked: !lock,
                  })
                }
              >
                {lock ? "Ouvrir" : "Privée"}
              </button>
            </figure>
          );
        })}
      </div>
      {couple ? (
        <form
          style={{ marginTop: "1.4rem" }}
          action={async (formData) => {
            await setVendorShareConsent(weddingId, formData.get("consent") === "on");
          }}
        >
          <label>
            <input type="checkbox" name="consent" defaultChecked={state.vendorShareConsent} /> J&apos;autorise
            l&apos;envoi de photos de notre mariage à nos prestataires
          </label>
          <p className="mk-muted">Ce choix est facultatif et modifiable à tout moment. Le retrait rebloque les envois.</p>
          <button className="mk-btn" type="submit">
            Enregistrer
          </button>
        </form>
      ) : (
        <p style={{ marginTop: "1.2rem" }}>
          <button className="mk-btn" type="button" disabled={!state.vendorShareConsent}>
            {state.vendorShareConsent ? "Partager aux prestataires" : "En attente de l'accord des mariés"}
          </button>
        </p>
      )}
      {!couple
        ? ["Préparatifs", "Cérémonie", "Couple", "Cocktail", "Soirée"].map((moment) => {
            const lock = momentLocked(state, moment);
            return (
              <p key={moment}>
                <button
                  type="button"
                  className="mk-btn-outline"
                  onClick={() => toggleGalleryLock(weddingId, { moment, locked: !lock })}
                >
                  {lock ? `Déverrouiller ${moment}` : `Verrouiller ${moment} pour les mariés`}
                </button>
                {lock?.lockedByRole === "photographer" ? ` · Verrouillé par ${photographerName}` : null}
              </p>
            );
          })
        : null}
    </div>
  );
}
