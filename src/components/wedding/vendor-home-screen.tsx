import Image from "next/image";
import Link from "next/link";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import type { VendorCategory } from "@/lib/domain/categories";
import { vendorSpaceTitle } from "@/lib/domain/vendor-space";

export function VendorHomeScreen({
  name,
  upcomingCount,
  weddingId,
  category,
  nextLabel,
  todoCount,
  deliveryLabel,
  urssafLabel,
}: {
  name: string;
  upcomingCount: number;
  weddingId: string | null;
  category: VendorCategory | null;
  nextLabel?: string;
  todoCount?: number;
  deliveryLabel?: string;
  urssafLabel?: string;
}) {
  const dayHref = weddingId ? `/mariage/${weddingId}/jour` : "/mariages";
  return (
    <div className="mk-home">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.6rem" }}>
        <Link href="/espace" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
      </header>
      <p className="mk-muted" style={{ marginTop: "2.2rem", letterSpacing: "0.18em", fontSize: "0.72rem", textTransform: "uppercase" }}>
        {vendorSpaceTitle(category)}
      </p>
      <h1 style={{ fontSize: "clamp(2.4rem, 8vw, 4rem)", fontWeight: 300, letterSpacing: "-0.03em", marginTop: "0.4rem" }}>
        Bonjour {name}
      </h1>
      <div style={{ position: "relative", marginTop: "1.6rem", height: "min(52vw, 280px)", borderRadius: 18, overflow: "hidden" }}>
        <Image src="/hero/couple-card.jpg" alt="" fill preload quality={85} sizes="100vw" style={{ objectFit: "cover" }} />
      </div>
      {nextLabel ? (
        <p className="mk-muted" style={{ marginTop: "0.9rem", fontSize: "0.9rem" }}>
          {nextLabel} · <Link href={dayHref}>Ouvrir la fiche jour J</Link>
        </p>
      ) : upcomingCount > 0 ? (
        <p className="mk-muted" style={{ marginTop: "0.9rem" }}>
          {upcomingCount} mariage{upcomingCount > 1 ? "s" : ""} à venir
        </p>
      ) : null}
      <nav className="mk-quick" aria-label="Actions rapides">
        <Link href="/espace/mariages/nouveau" className="primary">
          <i>+</i>
          <span>Nouveau mariage</span>
        </Link>
        <Link href={dayHref}>
          <i>◷</i>
          <span>Fiche jour J</span>
        </Link>
        <Link href="/messages">
          <i>✉</i>
          <span>Messages</span>
        </Link>
        <Link href="/agent">
          <i>✦</i>
          <span>Agent</span>
        </Link>
      </nav>
      <nav aria-label="Rubriques" style={{ marginTop: "1.6rem" }}>
        <Link href="/mariages" className="mk-section">
          <span>Ma saison</span>
          <small>{nextLabel || "Calendrier"}</small>
        </Link>
        <Link href="/dossiers" className="mk-section">
          <span>Dossiers</span>
          <small>{todoCount ? `${todoCount} choses à faire` : "À jour"}</small>
        </Link>
        <Link href="/livraisons" className="mk-section">
          <span>Livraisons</span>
          <small>{deliveryLabel || "Galeries"}</small>
        </Link>
        <Link href="/comptabilite" className="mk-section">
          <span>Comptabilité</span>
          <small>{urssafLabel || "Encaissements"}</small>
        </Link>
        <Link href="/marketing" className="mk-section">
          <span>Marketing</span>
          <small>Publications et avis</small>
        </Link>
        <Link href="/reglages" className="mk-section">
          <span>Réglages</span>
          <small>Compte</small>
        </Link>
      </nav>
    </div>
  );
}
