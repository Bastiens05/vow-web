"use client";

import { useEffect, useRef } from "react";
import "@/app/ringlink/ringlink.css";
import { RingsMark } from "@/components/brand/logo";
import { attachRinglinkMotion } from "./motion";
import { RingsCanvas } from "./rings-canvas";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

const SELLIER = "https://bastiensellier.com";
const NBSP = "\u00A0";

const POINTS = [
  {
    title: "Pilotez chaque mariage",
    text: "Devis, messages et documents au même endroit. Fini les e-mails éparpillés.",
  },
  {
    title: `100${NBSP}% gratuit pour les mariés`,
    text: "Les couples retrouvent tous leurs prestataires sans payer un centime.",
  },
  {
    title: "Un seul planning pour le jour J",
    text: "Chaque prestataire suit le même déroulé, minute par minute.",
  },
] as const;

const TRADES = ["Photographe", "Traiteur", "Fleuriste", "DJ", "Lieu"] as const;
const DAY = ["Préparatifs", "Cérémonie", "Réception"] as const;

export function RinglinkPage({ entry = "vitrine", band = false }: { entry?: "vitrine" | "app"; band?: boolean }) {
  const app = entry === "app";
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRoot = root.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    root.style.backgroundColor = "#000";
    body.style.backgroundColor = "#000";
    const node = scroller.current;
    const header = node?.querySelector(".ringlink-header");
    const onScroll = () => {
      if (!(header instanceof HTMLElement) || !node) return;
      header.classList.toggle("is-scrolled", node.scrollTop > 8);
    };
    const detach = node ? attachRinglinkMotion(node) : null;
    node?.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      root.style.backgroundColor = previousRoot;
      body.style.backgroundColor = previousBody;
      node?.removeEventListener("scroll", onScroll);
      detach?.();
    };
  }, []);

  return (
    <div className="ringlink" ref={scroller}>
      <a className="ringlink-skip" href="#hero">
        Aller au contenu
      </a>
      <RingsCanvas />
      <header className="ringlink-header">
        <a href="#hero" aria-label="Ringlink" className="ringlink-header-mark">
          <RingsMark className="ringlink-header-rings" />
        </a>
        {app ? (
          <nav className="ringlink-header-nav" aria-label="Compte">
            <a className="ringlink-header-login" href="/connexion">Se connecter</a>
            <a href="/inscription">Compte</a>
          </nav>
        ) : (
          <p className="ringlink-header-soon">Bientôt disponible</p>
        )}
      </header>
      <main>
        <section id="hero" className="ringlink-section ringlink-hero">
          <div className="ringlink-hero-photo" aria-hidden="true" />
          <div className="ringlink-hero-veil" aria-hidden="true" />
          <div className="ringlink-hero-fade" aria-hidden="true" />
          <div className="ringlink-hero-slot" aria-hidden="true" />
          <div className="ringlink-hero-mark">
            <RingsMark className="ringlink-hero-rings" />
            <span>RINGLINK</span>
          </div>
          <p className="ringlink-hero-kicker">Organisez</p>
          <h1>
            <span className="ringlink-break">Une alliance.</span>
            <span className="ringlink-break">Tous les liens.</span>
          </h1>
          <p className="ringlink-lead">
            <span className="ringlink-lead-line">Prestataires et mariés,</span>
            <span className="ringlink-lead-line">enfin réunis au même endroit.</span>
          </p>
          <div className="ringlink-hero-bottom">
          <ul className="ringlink-hero-card">
            <li>
              <HeroIcon kind="list" />
              <span>Tout au même endroit</span>
            </li>
            <li>
              <HeroIcon kind="heart" />
              <span>Pensé pour les mariés et leurs prestataires</span>
            </li>
            <li>
              <HeroIcon kind="lock" />
              <span>Gratuit pour les mariés</span>
            </li>
          </ul>
          {app ? (
            <>
              <div className="ringlink-hero-mobile-cta">
                <a className="ringlink-action ringlink-action-solid" href="/connexion">
                  Se connecter
                </a>
                <a className="ringlink-action" href="/inscription">
                  Créer un compte
                </a>
                <a className="ringlink-discover" href="#application">
                  Découvrir Ringlink
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </a>
              </div>
              <div className="ringlink-actions ringlink-hero-desk-cta">
                <a className="ringlink-action ringlink-action-solid" href="/inscription?role=vendor">
                  Je suis prestataire
                </a>
                <a className="ringlink-action" href="/inscription?role=couple">
                  Nous nous marions
                </a>
              </div>
            </>
          ) : (
            <p className="ringlink-soon">Bientôt disponible</p>
          )}
          </div>
        </section>

        <section id="application" className={band ? "ringlink-section ringlink-explain ringlink-band" : "ringlink-section ringlink-explain"} aria-labelledby="application-title">
          <p id="application-title" className="ringlink-kicker">
            L&apos;application
          </p>
          <ol className="ringlink-points">
            {POINTS.map((point, index) => (
              <li key={point.title}>
                <span className="ringlink-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <p className="ringlink-point-title">{point.title}</p>
                  <p className="ringlink-point-text">{point.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="prestataires" className="ringlink-section" aria-labelledby="prestataires-title">
          <h2 id="prestataires-title">
            <span className="ringlink-break">Un lien.</span>
            <span className="ringlink-break">Tous vos mariages.</span>
          </h2>
          <p className="ringlink-lead">
            Un seul lien à envoyer à vos mariés. Devis, documents, messages et planning, tout y est. Vous gagnez du temps sur chaque dossier.
          </p>
          <p className="ringlink-trades">{TRADES.join("  ·  ")}</p>
        </section>

        <section id="couples" className="ringlink-section" aria-labelledby="couples-title">
          <h2 id="couples-title">Vos prestataires, enfin réunis.</h2>
          <p className="ringlink-lead">Gratuit pour les mariés, sans limite.</p>
        </section>

        <section id="jour" className="ringlink-section" aria-labelledby="jour-title">
          <h2 id="jour-title">Le jour J, toute l&apos;équipe est synchro.</h2>
          <p className="ringlink-lead">{`Photographe, traiteur, DJ${NBSP}: chacun voit le même planning, à jour pour tous.`}</p>
          <ol className="ringlink-day">
            {DAY.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section id="bientot" className="ringlink-section ringlink-close" aria-labelledby="bientot-title">
          <h2 id="bientot-title">
            <span className="ringlink-close-line">Bientôt disponible</span>{" "}
            <span className="ringlink-close-line">pour les prestataires de mariage.</span>
          </h2>
          <p className="ringlink-signature">
            Imaginée par{" "}
            <a href={SELLIER} target="_blank" rel="noopener noreferrer">
              Bastien Sellier
              <span className="sr-only"> (nouvelle fenêtre)</span>
            </a>
            , photographe de mariage, pour les prestataires qu&apos;il croise chaque week-end.
          </p>
          <ul className="ringlink-footer">
            <li>
              <a href="/mentions-legales">Mentions légales</a>
            </li>
            <li>
              <a href="/confidentialite">Confidentialité</a>
            </li>
            <li>
              <a href="/tarifs">Tarifs</a>
            </li>
            <li>
              <a href="/cgu">CGU</a>
            </li>
            <li>
              <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}

function HeroIcon({ kind }: { kind: "list" | "heart" | "lock" }) {
  if (kind === "heart") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19.2s-5.4-3.3-5.4-7.2a3.2 3.2 0 0 1 5.4-2.3 3.2 3.2 0 0 1 5.4 2.3c0 3.9-5.4 7.2-5.4 7.2z" />
      </svg>
    );
  }
  if (kind === "lock") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6.2" y="10.2" width="11.6" height="9" rx="1.6" />
        <path d="M8.6 10.2V8.1a3.4 3.4 0 0 1 6.8 0v2.1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="3.6" width="12" height="16.8" rx="1.8" />
      <path d="M9 8.2h6M9 12h6M9 15.8h4" />
    </svg>
  );
}
