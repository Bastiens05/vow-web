"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RingsMark } from "@/components/brand/logo";
import { signOut } from "@/server/actions/auth";
import { COUPLE_FOND_KEY, COUPLE_FONDS, isCoupleFond, type CoupleFond, type CoupleNext } from "@/lib/domain/couple-home";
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
  progress: number;
  next: CoupleNext | null;
  message: { author: string; body: string } | null;
  tiles: { href: string; label: string }[];
  more: { href: string; label: string }[];
  initialFond?: CoupleFond;
}) {
  const [fond, setFond] = useState<CoupleFond>(initialFond ?? "ivoire");
  const [menu, setMenu] = useState(false);
  const [plus, setPlus] = useState(false);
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
    if (!(bar instanceof HTMLElement)) return;
    const previous = bar.style.display;
    bar.style.display = "none";
    return () => {
      bar.style.display = previous;
    };
  }, []);

  function changeFond() {
    const index = COUPLE_FONDS.indexOf(fond);
    const nextFond = COUPLE_FONDS[(index + 1) % COUPLE_FONDS.length] ?? "ivoire";
    setFond(nextFond);
    window.localStorage.setItem(COUPLE_FOND_KEY, nextFond);
  }

  const passed = clock.days === "0" && clock.hours === "0" && clock.minutes === "0";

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
          <span className="couple-home-initials">{initials}</span>
        </header>
        <div className="couple-home-copy">
          <p>Bonjour</p>
          <h1>{names}</h1>
          <p className="couple-home-kicker">Le grand jour</p>
          <p className="couple-home-days">{clock.days}</p>
          <p className="couple-home-unit">{passed ? "Le jour est passé" : "Jours restants"}</p>
          {passed ? null : <p className="couple-home-clock">{clock.hours} {clock.hours === "1" ? "heure" : "heures"} · {clock.minutes} min</p>}
          <p className="couple-home-date">{dateLabel}</p>
          <button type="button" className="couple-home-switch" onClick={changeFond}>Changer le fond</button>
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
        <div className="couple-home-split">
          <div>
            <p className="couple-home-label">Avancement</p>
            <p className="couple-home-percent">{progress} %</p>
            <div className="couple-home-bar" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
          </div>
          <Link href={next?.href ?? `/mariage/${weddingId}/equipe`} className="couple-home-next">
            <span>
              <span className="couple-home-label">Prochaine action</span>
              <strong>{next?.label ?? "Rien en attente"}</strong>
            </span>
            <em aria-hidden="true">→</em>
          </Link>
        </div>
        <p className="couple-home-access">Accès rapide</p>
        <ul className="couple-home-tiles">
          {tiles.map((tile) => (
            <li key={tile.href}>
              <Link href={tile.href}>{tile.label}</Link>
            </li>
          ))}
        </ul>
        <p className="couple-home-note">
          {message ? `Dernier message — ${message.author} : ${message.body}` : "Dernier message — aucun message de prestataire pour l'instant."}
        </p>
      </div>
      <nav className="couple-home-bar" aria-label="Espace mariés">
        <Link href={`/mariage/${weddingId}`}>Accueil</Link>
        <Link href={`/mariage/${weddingId}/retroplanning`}>Checklist</Link>
        <button type="button" className="couple-home-plus" aria-expanded={plus} aria-label="Ajouter" onClick={() => setPlus((value) => !value)}>+</button>
        <Link href={`/mariage/${weddingId}/messages`}>Messages</Link>
        <Link href="/reglages">Profil</Link>
      </nav>
      {plus ? (
        <div className="couple-home-drawer">
          <Link href={`/mariage/${weddingId}/equipe`}>Inviter un prestataire</Link>
          <Link href={`/mariage/${weddingId}/documents`}>Déposer un document</Link>
          <Link href={`/mariage/${weddingId}/messages`}>Écrire un message</Link>
        </div>
      ) : null}
    </div>
  );
}

function countdown(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return { days: "—", hours: "0", minutes: "0" };
  const target = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00+01:00`).getTime();
  const left = target - Date.now();
  if (left <= 0) return { days: "0", hours: "0", minutes: "0" };
  return {
    days: String(Math.floor(left / 86_400_000)),
    hours: String(Math.floor((left % 86_400_000) / 3_600_000)),
    minutes: String(Math.floor((left % 3_600_000) / 60_000)),
  };
}
