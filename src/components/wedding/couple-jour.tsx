"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { RingsMark } from "@/components/brand/logo";
import type { JourTone } from "@/lib/domain/jour-status";
import { broadcastVendorUpdate } from "@/server/actions/space";
import "./couple-jour.css";

export type JourVendorCard = { id: string; trade: string; name: string; initials: string };
export type JourStepCard = { id: string; time: string; title: string; place: string; label: string; tone: JourTone };

export function CoupleJour({
  weddingId,
  names,
  initials,
  dateLabel,
  venue,
  initialClock,
  nextLabel,
  nextTime,
  vendors,
  steps,
  live = false,
}: {
  weddingId: string;
  names: string;
  initials: string;
  dateLabel: string;
  venue: string;
  initialClock: string;
  nextLabel: string | null;
  nextTime: string | null;
  vendors: JourVendorCard[];
  steps: JourStepCard[];
  live?: boolean;
}) {
  const [clock, setClock] = useState(initialClock);
  const [open, setOpen] = useState(false);
  const [plus, setPlus] = useState(false);
  const [state, action, pending] = useActionState(broadcastVendorUpdate.bind(null, weddingId), {});

  useEffect(() => {
    const tick = () => {
      setClock(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()));
    };
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const bar = document.querySelector("[data-vow-tabbar]");
    if (!(bar instanceof HTMLElement)) return;
    const previous = bar.style.display;
    bar.style.display = "none";
    return () => {
      bar.style.display = previous;
    };
  }, []);

  return (
    <div className="couple-jour">
      <header className="couple-jour-top">
        <Link href={`/mariage/${weddingId}`} aria-label="Retour à l'accueil">←</Link>
        <span className="couple-jour-logo">
          <RingsMark className="couple-jour-rings" />
          <span className="couple-jour-title">
            Jour J
            {live ? <em>En direct</em> : null}
          </span>
          <small>Centre de contrôle</small>
        </span>
        <span className="couple-jour-initials">{initials}</span>
      </header>
      <div className="couple-jour-meta">
        <div>
          <p className="couple-jour-kicker">Aujourd&apos;hui</p>
          <p className="couple-jour-date">{dateLabel}</p>
          {venue ? <p>{venue}</p> : null}
        </div>
        <div>
          <p className="couple-jour-kicker">Heure actuelle</p>
          <p className="couple-jour-clock">{clock}</p>
          {nextLabel ? (
            <>
              <p className="couple-jour-kicker">Prochaine étape</p>
              <p>{nextLabel}{nextTime ? ` · ${nextTime}` : ""}</p>
            </>
          ) : null}
        </div>
      </div>
      <div className="couple-jour-orbit" aria-label="Prestataires">
        <div className="couple-jour-ring" />
        <div className="couple-jour-core">
          <span>{initials}</span>
          <strong>{names}</strong>
        </div>
        {vendors.map((vendor, index) => {
          const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(vendors.length, 1);
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const place = sin < -0.4 ? "top" : sin > 0.4 ? "bottom" : cos >= 0 ? "right" : "left";
          return (
            <Link
              key={vendor.id}
              href={`/mariage/${weddingId}/echange/${vendor.id}`}
              className="couple-jour-node"
              data-place={place}
              style={{ left: `calc(50% + ${cos * 150}px)`, top: `calc(50% + ${sin * 150}px)` }}
            >
              <span><TradeIcon trade={vendor.trade} /></span>
              <span className="couple-jour-words">
                <small>{vendor.trade}</small>
                <em>{vendor.name}</em>
              </span>
            </Link>
          );
        })}
      </div>
      <section className="couple-jour-announce">
        {open ? (
          <form action={action}>
            <label htmlFor="annonce">Nouvelle annonce</label>
            <textarea id="annonce" name="body" required rows={3} placeholder="Écrire aux prestataires" />
            {state.error ? <p>{state.error}</p> : null}
            {state.success ? <p>{state.success}</p> : null}
            <button type="submit" disabled={pending || vendors.length === 0}>{pending ? "Envoi…" : "Envoyer"}</button>
          </form>
        ) : (
          <button type="button" onClick={() => setOpen(true)}>
            <i aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M3.5 11.2 20.5 4.2 13.2 20.2 11.2 13.2z" /><path d="M11.2 13.2 20.5 4.2" /></svg>
            </i>
            <span>
              <strong>Envoyer une mise à jour</strong>
              <small>Prévenez tous vos prestataires en un clic</small>
            </span>
            <em>Nouvelle annonce</em>
          </button>
        )}
      </section>
      <section className="couple-jour-plan" aria-label="Planning du jour">
        <h2>Planning du jour</h2>
        {steps.length === 0 ? <p>Le déroulé n&apos;est pas encore écrit.</p> : null}
        <ol>
          {steps.map((step) => (
            <li key={step.id}>
              <time>{step.time}</time>
              <article>
                <span className="couple-jour-thumb" aria-hidden="true"><TradeIcon trade={step.title} /></span>
                <span>
                  <strong>{step.title}</strong>
                  {step.place ? <small>{step.place}</small> : null}
                </span>
                <em className={`couple-jour-badge is-${step.tone}`}>{step.label}</em>
                <b aria-hidden="true">›</b>
              </article>
            </li>
          ))}
        </ol>
      </section>
      <ul className="couple-jour-shortcuts">
        <li><Link href={`/mariage/${weddingId}/messages`}><strong>Messagerie</strong><small>Discussions privées</small></Link></li>
        <li><Link href={`/mariage/${weddingId}/documents`}><strong>Documents</strong><small>Partages & fichiers</small></Link></li>
        <li><Link href={`/mariage/${weddingId}/retroplanning`}><strong>Liste des tâches</strong><small>Suivi en temps réel</small></Link></li>
      </ul>
      <nav className="couple-jour-bar" aria-label="Espace mariés">
        <Link href={`/mariage/${weddingId}`}>Accueil</Link>
        <Link href={`/mariage/${weddingId}/retroplanning`}>Checklist</Link>
        <button type="button" className="couple-jour-plus" aria-expanded={plus} aria-label="Ajouter" onClick={() => setPlus((value) => !value)}>+</button>
        <Link href={`/mariage/${weddingId}/messages`}>Messages</Link>
        <Link href="/reglages">Profil</Link>
      </nav>
      {plus ? (
        <div className="couple-jour-drawer">
          <Link href={`/mariage/${weddingId}/equipe`}>Inviter un prestataire</Link>
          <Link href={`/mariage/${weddingId}/documents`}>Déposer un document</Link>
          <Link href={`/mariage/${weddingId}/messages`}>Écrire un message</Link>
        </div>
      ) : null}
    </div>
  );
}

function TradeIcon({ trade }: { trade: string }) {
  const key = trade.toLowerCase();
  const path = key.includes("photo")
    ? "M8 8.5h2.2l1-1.5h3.6l1 1.5H18v8H8zM13 15.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"
    : key.includes("trait") || key.includes("cuisine")
      ? "M8 6.5v11M12 6.5v11M16 6.5v6a2 2 0 0 1-2 2h-1"
      : key.includes("fleur") || key.includes("décor") || key.includes("decor")
        ? "M12 19.5V11M12 11c0-3 2.2-5 4.5-5-0.4 3-1.6 5-4.5 5zM12 11c0-3-2.2-5-4.5-5 0.4 3 1.6 5 4.5 5z"
        : key.includes("dj") || key.includes("mus")
          ? "M9 16.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM11 14.5V6.5l6-1.2v7M17 12.2a1.6 1.6 0 1 0 0-3.2"
          : key.includes("lieu") || key.includes("chât") || key.includes("chat")
            ? "M5 19.5V10l7-5 7 5v9.5H5zM10 19.5v-5h4v5"
            : "M8 7.5h8v10H8zM10 10.5h4M10 13.5h4";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
