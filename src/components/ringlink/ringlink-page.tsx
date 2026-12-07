"use client";

import { useEffect, useRef } from "react";
import "@/app/ringlink/ringlink.css";
import { InterlacedRings, RinglinkLogo } from "./logo";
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
    root.style.backgroundColor = "#F4F5F7";
    body.style.backgroundColor = "#F4F5F7";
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
        <a href="#hero" aria-label="Ringlink">
          <RinglinkLogo />
        </a>
        {app ? (
          <nav className="ringlink-header-nav" aria-label="Compte">
            <a href="/connexion">Connexion</a>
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
            <InterlacedRings className="ringlink-hero-rings" />
            <span>RINGLINK</span>
          </div>
          <p className="ringlink-hero-kicker">Organisez</p>
          <h1>
            <span className="ringlink-break">Une alliance.</span>
            <span className="ringlink-break">Tous les liens.</span>
          </h1>
          <p className="ringlink-lead">Prestataires et mariés, enfin réunis au même endroit.</p>
          <ul className="ringlink-hero-card">
            <li>
              <HeroIcon kind="stack" />
              <span>
                <strong>Tout au même endroit</strong>
              </span>
            </li>
            <li>
              <HeroIcon kind="people" />
              <span>
                <strong>Pensé pour les mariés et leurs prestataires</strong>
              </span>
            </li>
            <li>
              <HeroIcon kind="gift" />
              <span>
                <strong>Gratuit pour les mariés</strong>
              </span>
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

function HeroIcon({ kind }: { kind: "stack" | "people" | "gift" }) {
  const path =
    kind === "stack"
      ? "M8 4.5h5.5V7H8zM7 7h10v12.5H7z"
      : kind === "people"
        ? "M12 19.2s-5.2-3.2-5.2-7a3.1 3.1 0 0 1 5.2-2.2A3.1 3.1 0 0 1 17.2 12.2c0 3.8-5.2 7-5.2 7z"
        : "M12 3.2 18.2 6v5.4c0 3.8-2.5 6.4-6.2 7.8-3.7-1.4-6.2-4-6.2-7.8V6L12 3.2z";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
