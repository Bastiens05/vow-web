"use client";

import { useRef } from "react";

export function SavedMark({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p aria-live="polite" className="text-sm text-muted">
      {text}
    </p>
  );
}

export function useDebouncedSubmit(delay = 700) {
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<number | null>(null);
  function schedule(submitter?: HTMLElement | null) {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (submitter instanceof HTMLButtonElement) form.current?.requestSubmit(submitter);
      else form.current?.requestSubmit();
    }, delay);
  }
  return { form, schedule };
}
