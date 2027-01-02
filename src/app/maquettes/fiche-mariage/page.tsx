import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Maquette · Fiche mariage",
  robots: { index: false, follow: false, nocache: true },
};

const TABS = [
  "Aperçu",
  "Devis & factures",
  "Documents",
  "Planning du jour J",
  "Repérage",
  "Galerie & livraison",
  "Messages",
  "Équipe",
] as const;

const STEPS = [
  { label: "Devis signé et acompte reçu", done: true },
  { label: "Confirmer le repérage au Château de Cérons", done: false },
  { label: "Partager le planning du jour J avec le couple", done: false },
  { label: "Brief du second shooter, Léa Morel", done: false },
] as const;

const DOCS = [
  { label: "Liste des photos de groupe", status: "Demandé" },
  { label: "Déroulé horaire du château", status: "En attente" },
] as const;

const PHOTO_CHOICES = [
  { name: "Camille", status: "autorisée" },
  { name: "Julien", status: "en attente" },
] as const;

export default function MaquetteFicheMariagePage() {
  return (
    <div className="mqv mqv-fiche">
      <p className="mqv-trial">Essai Pro · 13 jours restants</p>
      <div className="mqv-shell">
        <header className="mqv-top">
          <Link className="mqv-back" href="/maquettes/accueil">
            <span aria-hidden="true">←</span>
            Accueil
          </Link>
          <div className="mqv-top-actions">
            <button className="mqv-bell" type="button" aria-label="Notifications, 3 non lues">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
                <path d="M10 19a2 2 0 0 0 4 0" />
              </svg>
              <span className="mqv-badge">3</span>
            </button>
            <span className="mqv-logout">Se déconnecter</span>
          </div>
        </header>

        <div className="mqv-fiche-head">
          <div>
            <p className="mqv-kicker">Fiche mariage</p>
            <h1>Camille Roux & Julien Martin</h1>
            <p className="mqv-meta">12 septembre 2027 · Château de Cérons</p>
            <p className="mqv-status">Signé · dans 253 jours · Thomas Lacoste</p>
          </div>
          <div className="mqv-quick">
            <span className="mqv-chip is-primary">Écrire au couple</span>
            <span className="mqv-chip">Planning</span>
            <span className="mqv-chip">Livrer</span>
          </div>
        </div>

        <div className="mqv-tabs-wrap">
          <nav className="mqv-tabs" aria-label="Fiche mariage">
            {TABS.map((tab) => (
              <span key={tab} className={`mqv-tab${tab === "Aperçu" ? " is-active" : ""}`}>
                {tab}
              </span>
            ))}
          </nav>
          <div className="mqv-tabs-fade" aria-hidden="true" />
          <details className="mqv-tab-more">
            <summary>Plus</summary>
            <div className="mqv-tab-menu" id="mqv-tab-overflow">
              {TABS.map((tab) => (
                <span key={tab} className={tab === "Aperçu" ? "is-active" : undefined}>
                  {tab}
                </span>
              ))}
            </div>
          </details>
        </div>

        <div className="mqv-overview">
          <section className="mqv-block">
            <h2>Paiements</h2>
            <div className="mqv-pay">
              <p>
                <small>Acompte</small>
                <strong>855 €</strong>
                <small>Payé</small>
              </p>
              <p>
                <small>Reste</small>
                <strong>1 995 €</strong>
                <small>À régler</small>
              </p>
            </div>
            <div className="mqv-bar" aria-hidden="true">
              <span />
            </div>
            <a className="mqv-invoice" href="#facture-2027-001">
              Facture d&apos;acompte n° 2027-001 · 855 €
            </a>
            <p className="mqv-pay-note">Solde de 1 995 € à régler avant le 27 septembre 2027.</p>
          </section>

          <section className="mqv-block">
            <h2>Prochaines étapes</h2>
            <ul className="mqv-check">
              {STEPS.map((step) => (
                <li key={step.label} className={step.done ? "is-done" : undefined}>
                  <i aria-hidden="true" />
                  <span>{step.label}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mqv-block mqv-docs">
          <h2>Documents demandés au couple</h2>
          <div className="mqv-doc mqv-doc-auth">
            <span>
              <a href="#autorisation-publication">Autorisation de publication des photos</a>
              <small className="mqv-choices">
                {PHOTO_CHOICES.map((choice) => (
                  <span key={choice.name}>
                    {choice.name} : {choice.status}
                  </span>
                ))}
              </small>
            </span>
            <em>Voir les choix</em>
          </div>
          {DOCS.map((doc) => (
            <div key={doc.label} className="mqv-doc">
              <span>{doc.label}</span>
              <em>{doc.status}</em>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
