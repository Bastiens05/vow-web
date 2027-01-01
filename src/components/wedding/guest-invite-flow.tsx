"use client";

import Link from "next/link";
import { useState } from "react";

const STEPS = ["qui", "prenom", "accord", "enfant", "selfie", "photos", "refus"] as const;

export function GuestInviteFlow({ token, step }: { token: string; step: string }) {
  const [role, setRole] = useState("self");
  const base = `/galerie/${encodeURIComponent(token)}/invitation`;
  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap guest-flow">
        <p className="fine">Galerie privée</p>
        {step === "qui" ? (
          <>
            <h1>Qui êtes-vous ?</h1>
            <p>Les mariés vous invitent à retrouver vos photos. L’analyse des visages reste fermée.</p>
            <label>
              <input type="radio" name="role" checked={role === "self"} onChange={() => setRole("self")} /> Adulte
            </label>
            <label>
              <input type="radio" name="role" checked={role === "teen"} onChange={() => setRole("teen")} /> 15-17 ans
            </label>
            <label>
              <input type="radio" name="role" checked={role === "child"} onChange={() => setRole("child")} /> Moins de 15 ans
            </label>
            <Link className="galerie-btn" href={`${base}?etape=prenom&role=${role}`}>
              Continuer
            </Link>
          </>
        ) : null}
        {step === "prenom" ? (
          <>
            <h1>Votre prénom</h1>
            <input aria-label="Votre prénom" placeholder="Prénom" />
            <Link className="galerie-btn" href={`${base}?etape=accord`}>
              Continuer
            </Link>
            <Link href={`${base}?etape=refus`}>Ne pas participer</Link>
          </>
        ) : null}
        {step === "accord" ? (
          <>
            <h1>Votre accord</h1>
            <p>Seules les photos déjà sélectionnées pourront être utilisées, et seulement après désignation manuelle du visage. Aucun gabarit n’est calculé tant que l’analyse est fermée.</p>
            <Link className="galerie-btn" href={`${base}?etape=selfie`}>
              Donner mon accord
            </Link>
            <Link href={`${base}?etape=refus`}>Refuser</Link>
          </>
        ) : null}
        {step === "enfant" ? (
          <>
            <h1>Accord de l’enfant et du parent</h1>
            <p>Avant 15 ans, l’enfant et un parent doivent tous les deux consentir.</p>
            <label>
              <input type="checkbox" /> Accord de l’enfant
            </label>
            <label>
              <input type="checkbox" /> Accord du parent
            </label>
            <Link className="galerie-btn" href={`${base}?etape=selfie`}>
              Continuer
            </Link>
          </>
        ) : null}
        {step === "selfie" ? (
          <>
            <h1>Selfie</h1>
            <p>Le selfie n’est pas analysé. L’analyse des visages reste désactivée.</p>
            <input type="file" accept="image/*" capture="user" aria-label="Selfie" />
            <Link className="galerie-btn" href={`${base}?etape=photos`}>
              Continuer
            </Link>
          </>
        ) : null}
        {step === "photos" ? (
          <>
            <h1>Vos photos</h1>
            <p>La recherche par visage est fermée. Vous pouvez ouvrir la galerie partagée.</p>
            <Link className="galerie-btn" href={`/galerie/${encodeURIComponent(token)}`}>
              Voir la galerie
            </Link>
          </>
        ) : null}
        {step === "refus" ? (
          <>
            <h1>Invitation refusée</h1>
            <p>Un refus ne change rien à l’accès aux photos si le lien vous a été transmis.</p>
            <Link href={`/galerie/${encodeURIComponent(token)}`}>Ouvrir la galerie</Link>
          </>
        ) : null}
        <p className="fine">{STEPS.includes(step as (typeof STEPS)[number]) ? "" : "Étape inconnue."}</p>
      </div>
    </div>
  );
}
