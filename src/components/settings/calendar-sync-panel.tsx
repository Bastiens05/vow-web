"use client";

import { useState } from "react";

export function CalendarSyncPanel({ url }: { url: string | null }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="form">
      <p className="fine">
        Ajoutez ce lien privé dans votre agenda. Ringlink y publie vos mariages, les étapes du jour J et vos rendez-vous.
        Ne le partagez pas : toute personne qui l&apos;a peut voir ces dates.
      </p>
      <div className="field">
        <label htmlFor="calendar-feed-url">Lien d&apos;abonnement</label>
        <input id="calendar-feed-url" readOnly value={url ?? "Lien inactif"} />
      </div>
      {url ? (
        <p>
          <button className="btn primary" type="button" onClick={() => void copyLink()}>
            {copied ? "Lien copié" : "Copier le lien"}
          </button>
        </p>
      ) : (
        <p className="fine">Le lien n&apos;est pas encore actif. Rechargez la page pour le créer.</p>
      )}
      <div className="group" style={{ marginTop: 28 }}>
        <h3>Google Agenda</h3>
        <p className="fine">Sur ordinateur : Paramètres → Ajouter un agenda → À partir de l&apos;URL. Collez le lien, puis validez.</p>
      </div>
      <div className="group">
        <h3>Apple Calendrier</h3>
        <p className="fine">Sur Mac : Fichier → Nouvel abonnement à un calendrier. Collez le lien. Sur iPhone : Réglages → Calendrier → Comptes → Ajouter un compte → Autre → Ajouter un cal. avec abonnement.</p>
      </div>
      <div className="group">
        <h3>Outlook</h3>
        <p className="fine">Ouvrez le calendrier → Ajouter un calendrier → S&apos;abonner à partir du web. Collez le lien, puis importez.</p>
      </div>
    </div>
  );
}
