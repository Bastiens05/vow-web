"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { RingsMark } from "@/components/brand/logo";
import { COUPLE_FOND_KEY, COUPLE_FONDS, isCoupleFond, type CoupleFond } from "@/lib/domain/couple-home";
import type { JourTone } from "@/lib/domain/jour-status";
import { broadcastVendorUpdate } from "@/server/actions/space";
import "./couple-jour.css";

const PHOTO: Record<CoupleFond, string> = {
  ivoire: "/images/fond-ivoire-mariage.webp",
  chateau: "/images/fond-chateau-mariage.webp",
  soleil: "/images/fond-coucher-mariage.webp",
};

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
}) {
  const [fond, setFond] = useState<CoupleFond>("ivoire");
  const [clock, setClock] = useState(initialClock);
  const [open, setOpen] = useState(false);
  const [plus, setPlus] = useState(false);
  const [state, action, pending] = useActionState(broadcastVendorUpdate.bind(null, weddingId), {});

  useEffect(() => {
    const saved = window.localStorage.getItem(COUPLE_FOND_KEY);
    if (isCoupleFond(saved)) setFond(saved);
  }, []);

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

  function changeFond() {
    const index = COUPLE_FONDS.indexOf(fond);
    const nextFond = COUPLE_FONDS[(index + 1) % COUPLE_FONDS.length] ?? "ivoire";
    setFond(nextFond);
    window.localStorage.setItem(COUPLE_FOND_KEY, nextFond);
  }

  return (
    <div className={`couple-jour${fond === "ivoire" ? "" : " is-night"}`}>
      <div className="couple-jour-stage">
        <div className="couple-jour-photo" style={{ backgroundImage: `url(${PHOTO[fond]})` }} />
        <div className="couple-jour-veil" />
        <div className="couple-jour-fade" />
        <header className="couple-jour-top">
          <Link href={`/mariage/${weddingId}`} aria-label="Retour à l'accueil">←</Link>
          <span className="couple-jour-logo">
            <RingsMark className="couple-jour-rings" />
            <span>Jour J</span>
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
                <p>{nextLabel}{nextTime ? ` ${nextTime}` : ""}</p>
              </>
            ) : null}
          </div>
        </div>
        <div className="couple-jour-orbit" aria-label="Prestataires">
          <div className="couple-jour-core">
            <span>{initials}</span>
            <strong>{names}</strong>
          </div>
          {vendors.map((vendor, index) => {
            const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(vendors.length, 1);
            const left = 50 + Math.cos(angle) * 38;
            const top = 50 + Math.sin(angle) * 38;
            return (
              <Link
                key={vendor.id}
                href={`/mariage/${weddingId}/echange/${vendor.id}`}
                className="couple-jour-node"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                <span>{vendor.initials}</span>
                <small>{vendor.trade}</small>
                <em>{vendor.name}</em>
              </Link>
            );
          })}
        </div>
        <button type="button" className="couple-jour-switch" onClick={changeFond}>Changer le fond</button>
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
                <strong>{step.title}</strong>
                {step.place ? <small>{step.place}</small> : null}
                <span className={`couple-jour-badge is-${step.tone}`}>{step.label}</span>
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
        <Link href={`/mariage/${weddingId}/retroplanning`} className="couple-jour-check" aria-label="Checklist">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M8.5 12.2l2.2 2.2 4.8-5" /></svg>
          Checklist
        </Link>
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
