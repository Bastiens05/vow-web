import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Maquette · Accueil prestataire",
  robots: { index: false, follow: false, nocache: true },
};

const SHORTCUTS: ReadonlyArray<{ href: string; label: string; icon: string; primary?: boolean }> = [
  { href: "/maquettes/accueil", label: "Mariages", icon: "calendar", primary: true },
  { href: "/maquettes/fiche-mariage", label: "Devis & factures", icon: "invoice" },
  { href: "/maquettes/accueil", label: "Messages", icon: "message" },
  { href: "/maquettes/accueil", label: "Agenda", icon: "clock" },
  { href: "/maquettes/accueil", label: "Galerie", icon: "image" },
];

const ROWS = [
  { href: "/maquettes/accueil", label: "Livraison", detail: "2 galeries en cours", icon: "delivery" },
  { href: "/maquettes/accueil", label: "Compta", detail: "855 € encaissés", icon: "compta" },
  { href: "/maquettes/accueil", label: "Marketing", detail: "1 contenu à valider", icon: "marketing" },
  { href: "/maquettes/accueil", label: "Réglages", detail: "Compte à jour", icon: "settings" },
] as const;

const WEEK = [
  { when: "mar. 5 janv.", what: "Rendez-vous Sarah & Hugo · 14h visio" },
  { when: "jeu. 7 janv.", what: "Livraison galerie Léa & Tom" },
] as const;

export default function MaquetteAccueilPage() {
  return (
    <div className="mqv mqv-home">
      <p className="mqv-trial">Essai Pro · 13 jours restants</p>
      <div className="mqv-shell">
        <header className="mqv-top">
          <Link className="mqv-logo" href="/maquettes/accueil">
            RINGLINK
          </Link>
          <div className="mqv-top-actions">
            <button className="mqv-bell" type="button" aria-label="Notifications, 3 non lues">
              <BellIcon />
              <span className="mqv-badge">3</span>
            </button>
            <span className="mqv-logout">Se déconnecter</span>
          </div>
        </header>

        <p className="mqv-kicker">Photographe</p>
        <h1 className="mqv-hello">Bonjour Thomas</h1>

        <div className="mqv-main">
          <section className="mqv-hero">
            <div className="mqv-photo">
              <Image
                src="/mockup/couple.jpg"
                alt="Camille Roux et Julien Martin"
                fill
                sizes="(max-width: 899px) 100vw, 58vw"
                quality={85}
                preload
              />
            </div>
            <nav className="mqv-shortcuts" aria-label="Raccourcis">
              {SHORTCUTS.map((item) => (
                <Link key={item.label} className={`mqv-shortcut${item.primary ? " is-primary" : ""}`} href={item.href}>
                  <span className="mqv-shortcut-icon">
                    <ShortcutIcon name={item.icon} />
                  </span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </section>

          <div className="mqv-col">
            <aside className="mqv-brief" aria-label="Point du matin">
              <p className="mqv-brief-label">Point du matin</p>
              <p>
                <span>Camille Roux & Julien Martin · dans 253 jours · Château de Cérons.</span>
                <span>Acompte 855 € reçu. Reste 1 995 €.</span>
                <span>2 documents encore attendus du couple.</span>
              </p>
            </aside>
            <nav className="mqv-side" aria-label="Rubriques">
              {ROWS.map((item) => (
                <Link key={item.label} className="mqv-row" href={item.href}>
                  <ShortcutIcon name={item.icon} />
                  <span className="mqv-row-title">{item.label}</span>
                  <span className="mqv-row-detail">{item.detail}</span>
                  <ChevronIcon />
                </Link>
              ))}
            </nav>
            <section className="mqv-week" aria-label="Cette semaine">
              <p className="mqv-week-label">Cette semaine</p>
              <ul>
                {WEEK.map((item) => (
                  <li key={item.when}>
                    <time>{item.when}</time>
                    <span>{item.what}</span>
                  </li>
                ))}
              </ul>
              <Link className="mqv-week-more" href="/maquettes/accueil">
                Voir l&apos;agenda →
              </Link>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="mqv-chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function ShortcutIcon({ name }: { name: string }) {
  if (name === "calendar") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </svg>
    );
  }
  if (name === "invoice") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M9 12h6M9 16h6" />
      </svg>
    );
  }
  if (name === "message") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.4A8.5 8.5 0 1 1 21 11.5z" />
      </svg>
    );
  }
  if (name === "clock") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  if (name === "image") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    );
  }
  if (name === "delivery") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 7h11v10H3z" />
        <path d="M14 10h4l3 3v4h-7" />
        <circle cx="7" cy="18" r="1.6" />
        <circle cx="17" cy="18" r="1.6" />
      </svg>
    );
  }
  if (name === "compta") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2" />
      </svg>
    );
  }
  if (name === "marketing") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11v3h4l10 5V6L7 11z" />
        <path d="M7 14l2 6h3l-2-5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </svg>
  );
}
