"use client";

import { useEffect, useRef } from "react";
import "@/app/ringlink/ringlink.css";
import { RinglinkLogo } from "./logo";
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
          <div className="ringlink-hero-slot" aria-hidden="true" />
          <h1>Une alliance. Tous les liens.</h1>
          <p className="ringlink-lead">La plateforme qui réunit prestataires et mariés, du premier devis au dernier slow.</p>
          {app ? (
            <div className="ringlink-actions">
              <a className="ringlink-action ringlink-action-solid" href="/inscription?role=vendor">
                Je suis prestataire
              </a>
              <a className="ringlink-action" href="/inscription?role=couple">
                Nous nous marions
              </a>
            </div>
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
