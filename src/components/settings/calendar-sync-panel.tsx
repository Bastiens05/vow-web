"use client";

import { useState } from "react";
import {
  calendarWebcalUrl,
  googleCalendarSubscribeUrl,
  outlookCalendarSubscribeUrl,
} from "@/lib/domain/calendar-feed";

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
    <div className="form agenda-sync">
      <p className="agenda-copy">
        Ajoutez ce lien privé à votre agenda : vos mariages, les étapes du jour J et vos rendez-vous s&apos;y afficheront
        automatiquement. Ne le partagez pas.
      </p>
      <div className="field">
        <label htmlFor="calendar-feed-url">Lien d&apos;abonnement</label>
        <input id="calendar-feed-url" readOnly value={url ?? "Lien inactif"} />
      </div>
      {url ? (
        <div className="agenda-actions">
          <a className="btn primary" href={calendarWebcalUrl(url)}>
            Ajouter à Apple Calendrier
          </a>
          <a className="btn" href={googleCalendarSubscribeUrl(url)} target="_blank" rel="noreferrer">
            Ajouter à Google Agenda
          </a>
          <a className="btn" href={outlookCalendarSubscribeUrl(url)} target="_blank" rel="noreferrer">
            Ajouter à Outlook
          </a>
          <button className="btn" type="button" onClick={() => void copyLink()}>
            {copied ? "Lien copié" : "Copier le lien"}
          </button>
        </div>
      ) : (
        <p className="agenda-copy">Le lien n&apos;est pas encore actif. Rechargez la page pour le créer.</p>
      )}
      <details className="agenda-howto">
        <summary>Autre méthode</summary>
        <p>Google Agenda : Paramètres → Ajouter un agenda → À partir de l&apos;URL. Collez le lien, puis validez.</p>
        <p>
          Apple Calendrier : sur Mac, Fichier → Nouvel abonnement à un calendrier. Sur iPhone, Réglages → Calendrier →
          Comptes → Ajouter un compte → Autre → Ajouter un cal. avec abonnement.
        </p>
        <p>Outlook : Calendrier → Ajouter un calendrier → S&apos;abonner à partir du web. Collez le lien, puis importez.</p>
      </details>
    </div>
  );
}
