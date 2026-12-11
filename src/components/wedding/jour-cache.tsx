"use client";

import { useEffect, useState } from "react";

type CachedSlot = { startsAt: string; title: string; place: string };
type CachedPlace = { label: string; address: string };
type CachedContact = { name: string; trade: string; phone: string };

export function JourCache({
  weddingId,
  slots,
  places = [],
  contacts = [],
}: {
  weddingId: string;
  slots: CachedSlot[];
  places?: CachedPlace[];
  contacts?: CachedContact[];
}) {
  const [offline, setOffline] = useState(false);
  const [savedAt, setSavedAt] = useState("");

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const key = `vow-jour-${weddingId}`;
    const stamp = new Date().toISOString();
    if (navigator.onLine) {
      localStorage.setItem(key, JSON.stringify({ savedAt: stamp, slots, places, contacts }));
      setSavedAt(stamp);
    } else {
      const stored = localStorage.getItem(key);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as { savedAt?: string };
          if (parsed.savedAt) setSavedAt(parsed.savedAt);
        } catch {
          setSavedAt("");
        }
      }
    }
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [weddingId, slots, places, contacts]);

  if (!offline) return null;
  const when = savedAt ? new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(savedAt)) : "";
  return <p className="mb-4 text-sm text-muted">hors ligne — dernière mise à jour {when || "inconnue"}</p>;
}
