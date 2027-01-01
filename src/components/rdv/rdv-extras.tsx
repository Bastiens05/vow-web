"use client";

import { useState } from "react";

const UNKNOWN = ["Ne sait pas encore", "Non défini", "Pas concerné"] as const;

export function RdvFallbacks() {
  const [choice, setChoice] = useState<string | null>(null);
  return (
    <div className="fallbacks">
      {UNKNOWN.map((label) => (
        <button
          key={label}
          type="button"
          className={`fallback${choice === label ? " selected" : ""}`}
          aria-pressed={choice === label}
          onClick={() => setChoice(label)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

type SpeechResult = { transcript?: string };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<SpeechResult>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
};

export function RdvNote() {
  const [note, setNote] = useState("");
  const [listening, setListening] = useState(false);

  function dictate() {
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Speech = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Speech) return;
    const recognition = new Speech();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (text) setNote((current) => [current, text].filter(Boolean).join(" "));
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="note">
      <textarea
        id="note"
        aria-label="Note libre"
        placeholder="Ajouter une note…"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <button
        type="button"
        className={`mic${listening ? " active" : ""}`}
        aria-label="Dictée vocale"
        title="Dictée vocale"
        onClick={dictate}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </button>
    </div>
  );
}
