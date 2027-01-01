"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

const STEPS = ["qui", "prenom", "accord", "enfant", "selfie", "photos", "refus"] as const;

export function GuestInviteFlow({ token, step }: { token: string; step: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const [role, setRole] = useState(params.get("role") || "self");
  const [name, setName] = useState(params.get("prenom") || "");
  const [childOk, setChildOk] = useState(false);
  const [parentOk, setParentOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = `/galerie/${encodeURIComponent(token)}/invitation`;
  const nextAfterName = role === "child" ? "enfant" : "accord";

  async function saveConsent(underFifteen: boolean) {
    const response = await fetch("/api/galerie/invite-consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        name,
        underFifteen,
        person: true,
        parent: underFifteen ? parentOk : false,
      }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error || "Le consentement n'a pas été enregistré.");
      return false;
    }
    return true;
  }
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
            <input aria-label="Votre prénom" placeholder="Prénom" value={name} onChange={(event) => setName(event.target.value)} />
            <Link className="galerie-btn" href={`${base}?etape=${nextAfterName}&role=${role}&prenom=${encodeURIComponent(name)}`}>
              Continuer
            </Link>
            <Link href={`${base}?etape=refus`}>Ne pas participer</Link>
          </>
        ) : null}
        {step === "accord" ? (
          <>
            <h1>Votre accord</h1>
            <p>Seules les photos déjà sélectionnées pourront être utilisées, et seulement après désignation manuelle du visage. Aucun gabarit n’est calculé tant que l’analyse est fermée.</p>
            <button
              type="button"
              className="galerie-btn"
              onClick={() => {
                void saveConsent(false).then((ok) => {
                  if (ok) router.push(`${base}?etape=selfie`);
                });
              }}
            >
              Donner mon accord
            </button>
            {error ? <p>{error}</p> : null}
            <Link href={`${base}?etape=refus`}>Refuser</Link>
          </>
        ) : null}
        {step === "enfant" ? (
          <>
            <h1>Accord de l’enfant et du parent</h1>
            <p>Avant 15 ans, l’enfant et un parent doivent tous les deux consentir.</p>
            <label>
              <input type="checkbox" checked={childOk} onChange={(event) => setChildOk(event.target.checked)} /> Accord de l’enfant
            </label>
            <label>
              <input type="checkbox" checked={parentOk} onChange={(event) => setParentOk(event.target.checked)} /> Accord du parent
            </label>
            <button
              type="button"
              className="galerie-btn"
              disabled={!childOk || !parentOk}
              onClick={() => {
                void saveConsent(true).then((ok) => {
                  if (ok) router.push(`${base}?etape=selfie`);
                });
              }}
            >
              Continuer
            </button>
            {error ? <p>{error}</p> : null}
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
