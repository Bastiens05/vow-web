"use client";

import { useState } from "react";
import { RingsMark } from "@/components/brand/logo";
import { daysUntil } from "@/lib/domain/next-actions";
import "./photographer-maquette.css";

type View = "accueil" | "mariage" | "messages";

const WEDDINGS = [
  {
    id: "lea",
    names: "Léa & Hugo",
    date: "24 avril 2027",
    countdown: "J-137",
    place: "Château de la Louvière",
    city: "Léognan",
    next: "Valider la liste de prises",
    photo: "/images/fond-ivoire-mariage.webp",
    steps: [
      { label: "Contrat signé", done: true },
      { label: "Acompte reçu", done: true },
      { label: "Documents complets", done: false },
    ],
    invite: false,
  },
  {
    id: "camille",
    names: "Camille & Léo",
    date: "12 juin 2027",
    countdown: "J-186",
    place: "Domaine des Glycines",
    city: "Bordeaux",
    next: "Envoyer le devis de la soirée",
    photo: "",
    steps: [
      { label: "Contrat signé", done: false },
      { label: "Acompte reçu", done: false },
      { label: "Documents complets", done: false },
    ],
    invite: true,
  },
  {
    id: "ines",
    names: "Inès & Marc",
    date: "18 septembre 2027",
    countdown: "J-284",
    place: "Villa des Pins",
    city: "Arcachon",
    next: "Inviter le couple",
    photo: "/images/fond-coucher-mariage.webp",
    steps: [
      { label: "Contrat signé", done: false },
      { label: "Acompte reçu", done: false },
      { label: "Documents complets", done: false },
    ],
    invite: true,
  },
] as const;

export function PhotographerMaquette() {
  const [view, setView] = useState<View>("accueil");
  const [plus, setPlus] = useState(false);

  function open(next: View) {
    setPlus(false);
    setView(next);
  }

  return (
    <div className="photo-maquette">
      <div className="photo-maquette-photo" aria-hidden="true" />
      <div className="photo-maquette-veil" aria-hidden="true" />
      <div className="photo-maquette-fade" aria-hidden="true" />
      <header className="photo-maquette-top">
        <span className="photo-maquette-brand">
          <RingsMark className="photo-maquette-rings" />
          <span>RINGLINK</span>
        </span>
        <span className="photo-maquette-avatar" aria-label="Bastien Sellier">BS</span>
      </header>

      <main className={view === "accueil" ? "photo-maquette-main" : "photo-maquette-main is-sheet"}>
        {view === "accueil" ? <Home onOpen={() => open("mariage")} /> : null}
        {view === "mariage" ? <Wedding onMessages={() => open("messages")} /> : null}
        {view === "messages" ? <Messages /> : null}
      </main>

      {plus ? <button type="button" className="photo-maquette-scrim" aria-label="Fermer" onClick={() => setPlus(false)} /> : null}
      {plus ? (
        <div className="photo-maquette-menu" role="dialog" aria-modal="true" aria-label="Ajouter">
          <ul>
            <li><button type="button" onClick={() => open("accueil")}><Icon kind="plus" /><span><strong>Nouveau mariage</strong><small>Ouvrir un dossier</small></span></button></li>
            <li><button type="button" onClick={() => open("mariage")}><Icon kind="invite" /><span><strong>Inviter le couple</strong><small>Léa & Hugo, ou un autre mariage</small></span></button></li>
            <li><button type="button" onClick={() => open("mariage")}><Icon kind="file" /><span><strong>Envoyer un document</strong><small>Contrat, devis, planning</small></span></button></li>
          </ul>
        </div>
      ) : null}

      <nav className="photo-maquette-bar" aria-label="Espace photographe">
        <button type="button" onClick={() => open("accueil")}><Icon kind="home" />Accueil</button>
        <button type="button" onClick={() => open("mariage")}><Icon kind="book" />Mariage</button>
        <button type="button" className={`photo-maquette-plus${plus ? " is-open" : ""}`} aria-expanded={plus} aria-label={plus ? "Fermer" : "Ajouter"} onClick={() => setPlus((value) => !value)}>+</button>
        <button type="button" onClick={() => open("messages")}><Icon kind="message" />Messages</button>
        <button type="button" onClick={() => open("accueil")}><Icon kind="user" />Profil</button>
      </nav>
    </div>
  );
}

const DELIVERY_ISO = "2027-06-05";

function parisToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function deliveryLabel() {
  const days = daysUntil(DELIVERY_ISO, parisToday());
  if (days === null || days < 0) return "Livraison passée";
  if (days === 0) return "Livraison aujourd'hui";
  return `Livraison dans ${days} jour${days > 1 ? "s" : ""}`;
}

function Home({ onOpen }: { onOpen: () => void }) {
  return (
    <>
      <p className="photo-maquette-hello">Bonjour</p>
      <h1>Bastien</h1>
      <p className="photo-maquette-lead">3 mariages à venir · 2 messages non lus</p>
      <ul className="photo-maquette-cards">
        {WEDDINGS.map((wedding) => (
          <li key={wedding.id}>
            <article className={wedding.photo ? "has-photo" : ""} style={wedding.photo ? ({ "--card-photo": `url(${wedding.photo})` } as React.CSSProperties) : undefined}>
              <p className="photo-maquette-count">{wedding.countdown}</p>
              <h2>{wedding.names}</h2>
              <p className="photo-maquette-meta">{wedding.date} · {wedding.place}</p>
              <p className="photo-maquette-next"><span>Prochaine étape</span>{wedding.next}</p>
              <ul className="photo-maquette-pills">
                {wedding.steps.map((step) => (
                  <li key={step.label} className={step.done ? "is-done" : ""}>{step.label}</li>
                ))}
              </ul>
              {wedding.invite ? (
                <button type="button" className="photo-maquette-invite" onClick={onOpen}>Inviter le couple</button>
              ) : (
                <button type="button" className="photo-maquette-open" onClick={onOpen}>Ouvrir le dossier</button>
              )}
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}

function Wedding({ onMessages }: { onMessages: () => void }) {
  return (
    <>
      <p className="photo-maquette-kicker">Photographe · Léa & Hugo</p>
      <h1>Château de la Louvière</h1>
      <p className="photo-maquette-lead">24 avril 2027 · Léognan · J-137</p>
      <section>
        <h2>Étapes</h2>
        <ul className="photo-maquette-steps">
          <li className="is-done"><b>1</b><span><strong>Contrat signé</strong><small>Le 2 décembre</small></span></li>
          <li className="is-done"><b>2</b><span><strong>Acompte reçu</strong><small>1 200 € encaissés</small></span></li>
          <li><b>3</b><span><strong>Documents complets</strong><small>Il manque la liste des proches</small></span></li>
        </ul>
      </section>
      <section>
        <h2>Documents</h2>
        <ul className="photo-maquette-docs">
          <li><span>Contrat</span><em>Signé</em></li>
          <li><span>Devis soirée</span><em>Envoyé</em></li>
          <li><span>Liste des prises</span><em>À valider</em></li>
        </ul>
      </section>
      <section>
        <h2>Planning du Jour J</h2>
        <ol className="photo-maquette-day">
          <li><time>14:00</time><span>Préparatifs, suite parentale</span></li>
          <li><time>16:00</time><span>Cérémonie au jardin des tilleuls</span></li>
          <li><time>19:30</time><span>Portraits dans l'orangerie</span></li>
          <li><time>22:30</time><span>Ouverture du bal</span></li>
        </ol>
      </section>
      <section>
        <h2>Galerie</h2>
        <article className="photo-maquette-gallery-card">
          <span className="photo-maquette-cover" style={{ backgroundImage: "url(/images/fond-ivoire-mariage.webp)" }} />
          <div>
            <p className="photo-maquette-delivery">{deliveryLabel()}</p>
            <p className="photo-maquette-meta">Livraison promise au contrat · <time dateTime={DELIVERY_ISO}>5 juin 2027</time></p>
            <a href="https://leaethugo.pixieset.com" target="_blank" rel="noreferrer">leaethugo.pixieset.com</a>
          </div>
          <a className="photo-maquette-invite" href="https://leaethugo.pixieset.com" target="_blank" rel="noreferrer">Ouvrir la galerie</a>
        </article>
      </section>
      <button type="button" className="photo-maquette-invite" onClick={onMessages}>Écrire à Léa & Hugo</button>
    </>
  );
}

function Messages() {
  return (
    <>
      <p className="photo-maquette-kicker">Messages</p>
      <h1>Léa & Hugo</h1>
      <p className="photo-maquette-lead">Château de la Louvière · 2 non lus</p>
      <ul className="photo-maquette-thread">
        <li className="is-them">
          <p>Bonjour Bastien, est-ce que la cérémonie au jardin vous va pour la lumière de 16 h ?</p>
          <time>Léa · hier</time>
        </li>
        <li>
          <p>Oui. Je serai là dès 14 h pour les préparatifs, puis les portraits dans l'orangerie.</p>
          <time>Vous · hier</time>
        </li>
        <li className="is-them">
          <p>Parfait. On vous envoie la liste des proches cette semaine.</p>
          <time>Hugo · ce matin</time>
        </li>
      </ul>
      <p className="photo-maquette-composer">Écrire un message</p>
    </>
  );
}

function Icon({ kind }: { kind: "home" | "book" | "message" | "user" | "plus" | "invite" | "file" }) {
  const path = kind === "home"
    ? "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-5v-5H10v5H5a1 1 0 0 1-1-1z"
    : kind === "book"
      ? "M7 5.5h8.5A2.5 2.5 0 0 1 18 8v11H9.2A2.2 2.2 0 0 0 7 16.8zM7 5.5v11.3"
      : kind === "message"
        ? "M5 6.5h14v9H9l-4 3z"
        : kind === "user"
          ? "M12 12.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM6.2 19.2v-1.1A3.6 3.6 0 0 1 9.8 14.5h4.4a3.6 3.6 0 0 1 3.6 3.6v1.1"
          : kind === "plus"
            ? "M12 6.5v11M6.5 12h11"
            : kind === "invite"
              ? "M8.2 10.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM4.8 17.2v-.8A3.2 3.2 0 0 1 8 13.2h.5M16.2 8.2h4M18.2 6.2v4"
              : "M8 4.8h5.2L18 9.6v9.6H8zM13.2 4.8V9.6H18";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
