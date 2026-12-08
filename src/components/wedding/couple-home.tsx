"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { RingsMark } from "@/components/brand/logo";
import { signOut } from "@/server/actions/auth";
import { COUPLE_FOND_KEY, COUPLE_FONDS, isCoupleFond, type CoupleFond, type CoupleNext } from "@/lib/domain/couple-home";
import { RisingMenu, couplePlusActions } from "@/components/wedding/rising-menu";
import "./couple-home.css";

const PHOTO: Record<CoupleFond, string> = {
  ivoire: "/images/fond-ivoire-mariage.webp",
  chateau: "/images/fond-chateau-mariage.webp",
  soleil: "/images/fond-coucher-mariage.webp",
};

export function CoupleHome({
  weddingId,
  names,
  initials,
  dateLabel,
  weddingDate,
  progress,
  next,
  message,
  tiles,
  more,
  initialFond,
}: {
  weddingId: string;
  names: string;
  initials: string;
  dateLabel: string;
  weddingDate: string;
  progress: number | null;
  next: CoupleNext | null;
  message: { author: string; body: string } | null;
  tiles: { href: string; label: string }[];
  more: { href: string; label: string }[];
  initialFond?: CoupleFond;
}) {
  const [fond, setFond] = useState<CoupleFond>(initialFond ?? "ivoire");
  const [menu, setMenu] = useState(false);
  const [plus, setPlus] = useState(false);
  const plusId = useId();
  const [clock, setClock] = useState(() => countdown(weddingDate));

  useEffect(() => {
    if (initialFond) return;
    const saved = window.localStorage.getItem(COUPLE_FOND_KEY);
    if (isCoupleFond(saved)) setFond(saved);
  }, [initialFond]);

  useEffect(() => {
    const tick = () => setClock(countdown(weddingDate));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [weddingDate]);

  useEffect(() => {
    const bar = document.querySelector("[data-vow-tabbar]");
    const appbar = document.querySelector("[data-vow-appbar]");
    const previousBar = bar instanceof HTMLElement ? bar.style.display : "";
    const previousApp = appbar instanceof HTMLElement ? appbar.style.display : "";
    if (bar instanceof HTMLElement) bar.style.display = "none";
    if (appbar instanceof HTMLElement) appbar.style.display = "none";
    return () => {
      if (bar instanceof HTMLElement) bar.style.display = previousBar;
      if (appbar instanceof HTMLElement) appbar.style.display = previousApp;
    };
  }, []);

  function changeFond() {
    const index = COUPLE_FONDS.indexOf(fond);
    const nextFond = COUPLE_FONDS[(index + 1) % COUPLE_FONDS.length] ?? "ivoire";
    setFond(nextFond);
    window.localStorage.setItem(COUPLE_FOND_KEY, nextFond);
  }

  const since = clock.mode === "since";

  return (
    <div className={`couple-home${fond === "ivoire" ? "" : " is-night"}`}>
      <div className="couple-home-stage">
        <div className="couple-home-photo" style={{ backgroundImage: `url(${PHOTO[fond]})` }} />
        <div className="couple-home-veil" />
        <div className="couple-home-fade" />
        <header className="couple-home-top">
          <button type="button" className="couple-home-menu-button" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu((value) => !value)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <span className="couple-home-logo">
            <RingsMark className="couple-home-rings" />
            <span>RINGLINK</span>
          </span>
          <span className="couple-home-tools">
            <button type="button" className="couple-home-fond" aria-label="Changer le fond" onClick={changeFond}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <rect x="4" y="5" width="16" height="14" rx="2" />
                <path d="M8 15l3.2-3.2a1 1 0 0 1 1.4 0L16 15" />
                <circle cx="9" cy="9" r="1" />
              </svg>
            </button>
            <span className="couple-home-initials">{initials}</span>
          </span>
        </header>
        <div className="couple-home-copy">
          <p>Bonjour</p>
          <h1>{names}</h1>
          {clock.mode === "today" ? (
            <p className="couple-home-today">Le grand jour</p>
          ) : (
            <>
              <p className="couple-home-kicker">{since ? "Mariés depuis" : "Jours restants"}</p>
              <p className="couple-home-days">{clock.days}</p>
              <p className="couple-home-unit">{since ? (clock.days === "1" ? "jour" : "jours") : "avant le mariage"}</p>
            </>
          )}
          <p className="couple-home-date">{clock.mode === "today" ? longFrenchDate(weddingDate) : dateLabel}</p>
        </div>
      </div>
      {menu ? (
        <div className="couple-home-drawer">
          {more.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
          <Link href="/reglages">Profil</Link>
          <form action={signOut}>
            <button type="submit">Se déconnecter</button>
          </form>
        </div>
      ) : null}
      <div className="couple-home-sheet">
        {since ? (
          <section className="couple-home-after" aria-label="Après le mariage">
            <p className="couple-home-label">Après le mariage</p>
            <ul>
              <li>
                <Link href={`/mariage/${weddingId}/jour-j`}>
                  <span><strong>Souvenirs</strong><small>Revoir le jour</small></span>
                </Link>
              </li>
              <li>
                <Link href={`/mariage/${weddingId}/documents`}>
                  <span><strong>Photos à recevoir</strong><small>Les fichiers de vos prestataires</small></span>
                </Link>
              </li>
              <li>
                <Link href={`/mariage/${weddingId}/messages`}>
                  <span><strong>Avis</strong><small>Dire merci à vos prestataires</small></span>
                </Link>
              </li>
            </ul>
          </section>
        ) : progress === null ? (
          <Link href={next?.href ?? `/mariage/${weddingId}/retroplanning`} className="couple-home-split couple-home-next">
            <span>
              <span className="couple-home-label">Rétroplanning</span>
              <strong>{next?.label ?? "Commencez votre rétroplanning"}</strong>
            </span>
            <em aria-hidden="true">→</em>
          </Link>
        ) : (
          <div className="couple-home-split">
            <div>
              <p className="couple-home-label">Avancement</p>
              <p className="couple-home-percent">{progress} %</p>
              <div className="couple-home-meter" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
            </div>
            <Link href={next?.href ?? `/mariage/${weddingId}/retroplanning`} className="couple-home-next">
              <span>
                <span className="couple-home-label">Prochaine action</span>
                <strong>{next?.label ?? "Rien en attente"}</strong>
              </span>
              <em aria-hidden="true">→</em>
            </Link>
          </div>
        )}
        <p className="couple-home-access">Accès rapide</p>
        <ul className="couple-home-tiles">
          {tiles.map((tile) => (
            <li key={tile.href}>
              <Link href={tile.href}><TileIcon label={tile.label} />{tile.label}</Link>
            </li>
          ))}
        </ul>
        <p className="couple-home-note">
          {message ? `Dernier message — ${message.author} : ${message.body}` : "Dernier message — aucun message de prestataire pour l'instant."}
        </p>
      </div>
      <nav className="couple-home-bar" aria-label="Espace mariés">
        <Link href={`/mariage/${weddingId}`}><BarIcon kind="home" />Accueil</Link>
        <Link href={`/mariage/${weddingId}/retroplanning`}><BarIcon kind="check" />Checklist</Link>
        <button type="button" className={`couple-home-plus${plus ? " is-open" : ""}`} aria-expanded={plus} aria-controls={plusId} aria-haspopup="dialog" aria-label={plus ? "Fermer" : "Ajouter"} onClick={() => setPlus((value) => !value)}>+</button>
        <Link href={`/mariage/${weddingId}/messages`}><BarIcon kind="message" />Messages</Link>
        <Link href="/reglages"><BarIcon kind="user" />Profil</Link>
      </nav>
      <RisingMenu id={plusId} open={plus} label="Ajouter" actions={couplePlusActions(weddingId)} onClose={() => setPlus(false)} />
    </div>
  );
}

function longFrenchDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))),
  );
}

function parisDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function countdown(iso: string) {
  const wedding = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wedding)) return { mode: "unknown" as const, days: "—", hours: "0", minutes: "0" };
  const diff = Math.round((Date.parse(`${wedding}T12:00:00Z`) - Date.parse(`${parisDay()}T12:00:00Z`)) / 86_400_000);
  if (diff === 0) return { mode: "today" as const, days: "0", hours: "0", minutes: "0" };
  if (diff > 0) return { mode: "until" as const, days: String(diff), hours: "0", minutes: "0" };
  return { mode: "since" as const, days: String(-diff), hours: "0", minutes: "0" };
}

function TileIcon({ label }: { label: string }) {
  const kind = label.toLowerCase();
  const path = kind.includes("jour")
    ? "M7 4.5h10v14H7zM7 8h10M10 4.5V3M14 4.5V3"
    : kind.includes("invit")
      ? "M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 18v-1.2A3.3 3.3 0 0 1 7.8 13.5h.4M16 10a2.4 2.4 0 1 0 0-4.8M14.2 13.7a3 3 0 0 1 3.3 3V18"
      : kind.includes("budget")
        ? "M12 4.5v15M8 8.5c0-1.4 1.8-2.2 4-2.2s4 .8 4 2.2-1.8 2-4 2-4 .7-4 2.1 1.8 2.2 4 2.2 4-.8 4-2.2"
        : kind.includes("document")
          ? "M8 4.5h6l4 4V19.5H8zM14 4.5V9h4"
          : "M9 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM15.5 10.2a2.2 2.2 0 1 0 0-4.4M5.2 18.5v-1A3.2 3.2 0 0 1 8.4 14.3h1.2M14 14.6a2.8 2.8 0 0 1 2.8 2.8v1.1";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function BarIcon({ kind }: { kind: "home" | "check" | "message" | "user" }) {
  const path = kind === "home"
    ? "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-5v-5H10v5H5a1 1 0 0 1-1-1z"
    : kind === "check"
      ? "M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM8.5 12.2l2.2 2.2 4.6-4.8"
      : kind === "message"
        ? "M5 6.5h14v9H9l-4 3z"
        : "M12 12.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM6.2 19.2v-1.1A3.6 3.6 0 0 1 9.8 14.5h4.4a3.6 3.6 0 0 1 3.6 3.6v1.1";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
