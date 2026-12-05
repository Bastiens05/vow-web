"use client";

import { useEffect, useRef } from "react";
import { RinglinkLogo } from "./logo";
import { attachRinglinkMotion } from "./motion";
import { RingsCanvas } from "./rings-canvas";

const SELLIER = "https://bastiensellier.com";

const POINTS = [
  {
    title: "Espace prestataire de mariage",
    text: "Devis, messages, documents.",
  },
  {
    title: "Gratuit pour les couples",
    text: null,
  },
  {
    title: "Tout le mariage au même endroit",
    text: null,
  },
] as const;

const TRADES = ["Photographe", "Traiteur", "Fleuriste", "DJ", "Lieu"] as const;
const DAY = ["Préparatifs", "Cérémonie", "Réception"] as const;

export function RinglinkPage() {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRoot = root.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    root.style.backgroundColor = "#0B0B0C";
    body.style.backgroundColor = "#0B0B0C";
    const node = scroller.current;
    const detach = node ? attachRinglinkMotion(node) : null;
    return () => {
      root.style.backgroundColor = previousRoot;
      body.style.backgroundColor = previousBody;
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
        <p className="ringlink-header-soon">Bientôt disponible</p>
      </header>
      <main>
        <section id="hero" className="ringlink-section ringlink-hero">
          <h1>Tous vos prestataires. Un seul lien.</h1>
          <p className="ringlink-soon">Bientôt disponible</p>
        </section>

        <section id="application" className="ringlink-section ringlink-explain" aria-labelledby="application-title">
          <p id="application-title" className="ringlink-kicker">
            L&apos;application
          </p>
          <ol className="ringlink-points">
            {POINTS.map((point, index) => (
              <li key={point.title}>
                <span className="ringlink-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <p className="ringlink-point-title">{point.title}</p>
                  {point.text ? <p className="ringlink-point-text">{point.text}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="prestataires" className="ringlink-section" aria-labelledby="prestataires-title">
          <h2 id="prestataires-title">Un espace par métier.</h2>
          <p className="ringlink-lead">Devis, documents, messages et le planning du jour J.</p>
          <p className="ringlink-trades">{TRADES.join("  ·  ")}</p>
        </section>

        <section id="couples" className="ringlink-section" aria-labelledby="couples-title">
          <h2 id="couples-title">Gratuit pour les couples.</h2>
          <p className="ringlink-lead">Tous les prestataires, au même endroit.</p>
        </section>

        <section id="jour" className="ringlink-section" aria-labelledby="jour-title">
          <h2 id="jour-title">Le jour J.</h2>
          <p className="ringlink-lead">Toute l&apos;équipe suit le même planning.</p>
          <ol className="ringlink-day">
            {DAY.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section id="bientot" className="ringlink-section ringlink-close" aria-labelledby="bientot-title">
          <h2 id="bientot-title">Bientôt disponible.</h2>
          <p className="ringlink-signature">
            Une application imaginée par{" "}
            <a href={SELLIER} target="_blank" rel="noopener noreferrer">
              Bastien Sellier
              <span className="sr-only"> (nouvelle fenêtre)</span>
            </a>
            , photographe de mariage.
          </p>
          <ul className="ringlink-footer">
            <li>
              <a href="/mentions-legales">Mentions légales</a>
            </li>
            <li>
              <a href="/confidentialite">Confidentialité</a>
            </li>
            <li>
              <a href="/cgu">CGU</a>
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
