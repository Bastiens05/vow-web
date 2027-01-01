"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { InboxThread } from "@/server/data";

const FILTERS = [
  ["tous", "Tous"],
  ["couples", "Couples"],
  ["equipes", "Équipes"],
  ["prospects", "Prospects"],
] as const;

export function InboxSidebar({
  threads,
  filtre,
  activeId,
  queryBase,
  backHref = "/espace",
  backLabel = "Accueil",
  showFilters = true,
  newHref = "/espace/mariages/nouveau",
}: {
  threads: InboxThread[];
  filtre: string;
  activeId: string | null;
  queryBase: string;
  backHref?: string;
  backLabel?: string;
  showFilters?: boolean;
  newHref?: string;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return threads.filter((thread) => {
      if (filtre === "couples" && thread.prospect) return false;
      if (filtre === "equipes" && (thread.prospect || !thread.hasTeam)) return false;
      if (filtre === "prospects" && !thread.prospect) return false;
      if (!needle) return true;
      return `${thread.title} ${thread.body}`.toLowerCase().includes(needle);
    });
  }, [threads, filtre, query]);

  function hrefFor(thread: InboxThread) {
    if (thread.leadId) return `/marketing?demande=${thread.leadId}`;
    const params = new URLSearchParams();
    if (filtre !== "tous") params.set("filtre", filtre);
    params.set("fil", thread.weddingId);
    return `${queryBase}?${params.toString()}`;
  }

  return (
    <aside className="sidebar">
      <div className="top">
        <Link className="back" href={backHref}>
          ← {backLabel}
        </Link>
        <div className="tools">
          <button className="icon" type="button" aria-label="Rechercher" onClick={() => setSearchOpen((open) => !open)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </button>
          <Link className="icon" href="/reglages" aria-label="Options de la messagerie">
            <span className="dots">···</span>
          </Link>
        </div>
      </div>
      <div className="listhead">
        <h1>Messages</h1>
        <Link className="icon" href={newHref} aria-label="Nouveau message">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      </div>
      {showFilters ? (
        <div className="segments" role="group" aria-label="Filtrer les conversations">
          {FILTERS.map(([id, label]) => (
            <Link
              key={id}
              href={id === "tous" ? "/messages" : `/messages?filtre=${id}`}
              className={filtre === id ? "on" : ""}
              aria-pressed={filtre === id}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: 1, minHeight: 38, borderRadius: 10, fontSize: 14 }}
            >
              {label}
            </Link>
          ))}
        </div>
      ) : null}
      {searchOpen ? (
        <label className="search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            aria-label="Rechercher une conversation"
            placeholder="Rechercher"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </label>
      ) : null}
      <nav className="list" aria-label="Conversations">
        {visible.length === 0 ? <p className="empty">Aucune conversation trouvée.</p> : null}
        {visible.map((thread) => {
          const selected = activeId === thread.weddingId;
          return (
            <Link
              key={thread.weddingId}
              href={hrefFor(thread)}
              className={`convrow${selected ? " selected" : ""}${thread.unread ? " unread" : ""}`}
            >
              {thread.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="avatar" src={thread.photo} alt="" />
              ) : (
                <span className="avatar">{thread.initials}</span>
              )}
              <span className="content">
                <span className="line">
                  <span className="name">{thread.title}</span>
                  <span className="time">{threadTime(thread.createdAt)}</span>
                </span>
                <span className="second">
                  <span className="preview">{thread.body}</span>
                  {thread.unread ? <span className="dot" role="img" aria-label="Non lu" /> : null}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

function threadTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  if (day === today) {
    return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(date);
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(yesterday);
  if (day === yesterdayKey) return "Hier";
  const ageDays = (Date.now() - date.getTime()) / 86_400_000;
  if (ageDays < 7) return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long" }).format(date);
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" }).format(date);
}
