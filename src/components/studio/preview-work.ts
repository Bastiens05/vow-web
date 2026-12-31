"use client";

import { useEffect, useState } from "react";
import {
  PREVIEW_WORK_KEY,
  emptyPreviewWork,
  readPreviewWork,
  type PreviewWork,
} from "@/lib/domain/agent-work";

const EVENT = "ringlink-preview-work";

export function loadPreviewWork(): PreviewWork {
  if (typeof window === "undefined") return emptyPreviewWork();
  return readPreviewWork(window.localStorage.getItem(PREVIEW_WORK_KEY));
}

export function savePreviewWork(work: PreviewWork) {
  window.localStorage.setItem(PREVIEW_WORK_KEY, JSON.stringify(work));
  window.dispatchEvent(new Event(EVENT));
}

export function usePreviewWork(): [PreviewWork, (next: PreviewWork) => void] {
  const [work, setWork] = useState<PreviewWork>(emptyPreviewWork);

  useEffect(() => {
    const sync = () => setWork(loadPreviewWork());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function update(next: PreviewWork) {
    savePreviewWork(next);
    setWork(next);
  }

  return [work, update];
}
