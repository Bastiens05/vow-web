"use client";

import { useState } from "react";
import { savePremierRdvAnswer } from "@/server/actions/rdv";

const UNKNOWN = ["Ne sait pas encore", "Non défini", "Pas concerné"] as const;

export function RdvFallbacks({
  question,
  initialFallback,
  initialNote,
}: {
  question: number;
  initialFallback: string;
  initialNote: string;
}) {
  const [choice, setChoice] = useState<string | null>(initialFallback || null);
  return (
    <div className="fallbacks">
      <input type="hidden" name="question" value={question} form="rdv-extras" />
      <input type="hidden" name="fallback" value={choice ?? ""} form="rdv-extras" />
      <input type="hidden" name="note" value={initialNote} form="rdv-extras" id="rdv-note-sync" />
      {UNKNOWN.map((label) => (
        <button
          key={label}
          type="button"
          className={`fallback${choice === label ? " selected" : ""}`}
          aria-pressed={choice === label}
          onClick={() => {
            const next = choice === label ? null : label;
            setChoice(next);
            const form = document.getElementById("rdv-extras") as HTMLFormElement | null;
            const fallback = form?.elements.namedItem("fallback") as HTMLInputElement | null;
            const noteField = form?.elements.namedItem("note") as HTMLInputElement | null;
            const note = document.getElementById("note") as HTMLTextAreaElement | null;
            if (fallback) fallback.value = next ?? "";
            if (noteField && note) noteField.value = note.value;
            form?.requestSubmit();
          }}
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

export function RdvNote({
  question,
  initialNote,
  fallback,
}: {
  question: number;
  initialNote: string;
  fallback: string;
}) {
  const [note, setNote] = useState(initialNote);
  const [listening, setListening] = useState(false);

  function persist(next: string) {
    const data = new FormData();
    data.set("question", String(question));
    const liveFallback = (document.querySelector('#rdv-extras input[name="fallback"]') as HTMLInputElement | null)?.value ?? fallback;
    data.set("fallback", liveFallback);
    data.set("note", next);
    data.set("answer", "");
    void savePremierRdvAnswer(data);
  }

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
      if (!text) return;
      setNote((current) => {
        const merged = [current, text].filter(Boolean).join(" ");
        persist(merged);
        return merged;
      });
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
        onBlur={() => persist(note)}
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

export function RdvSaveForm({ question }: { question: number }) {
  return <form id="rdv-extras" action={savePremierRdvAnswer} hidden aria-hidden="true" data-question={question} />;
}
