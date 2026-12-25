"use client";

import { useEffect, useRef, useState } from "react";

export const UNDO_MS = 5000;

/** Holds a destructive change until the toast expires. Cancel keeps the data. */
export function useUndoable<T>(commit: (item: T) => void) {
  const pending = useRef<T | null>(null);
  const commitRef = useRef(commit);
  const timer = useRef<number | null>(null);
  const [item, setItem] = useState<T | null>(null);

  useEffect(() => {
    commitRef.current = commit;
  });

  function clearTimer() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }

  function settle() {
    clearTimer();
    const current = pending.current;
    pending.current = null;
    setItem(null);
    if (current) commitRef.current(current);
  }

  function arm(next: T) {
    if (pending.current) settle();
    pending.current = next;
    setItem(next);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      const current = pending.current;
      pending.current = null;
      setItem(null);
      if (current) commitRef.current(current);
    }, UNDO_MS);
  }

  function cancel() {
    clearTimer();
    pending.current = null;
    setItem(null);
  }

  useEffect(() => {
    return () => {
      clearTimer();
      if (pending.current) commitRef.current(pending.current);
    };
  }, []);

  return { item, arm, cancel };
}

export function UndoToast({ message, onUndo }: { message: string; onUndo: () => void }) {
  return (
    <div
      className="fixed inset-x-4 bottom-24 z-50 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-ivory md:bottom-8 md:left-auto md:right-8 md:w-96"
      role="status"
    >
      <p>
        {message} —{" "}
        <button type="button" className="min-h-11 font-medium underline" onClick={onUndo}>
          Annuler
        </button>
      </p>
    </div>
  );
}
