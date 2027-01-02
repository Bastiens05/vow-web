import Link from "next/link";
import { DeskTop, DeskTrial } from "@/components/vendor/desk-chrome";
import { HeroPhotoControl } from "@/components/vendor/hero-photo-control";
import { ChevronIcon, ShortcutIcon } from "@/components/vendor/desk-icons";
import type { VendorCategory } from "@/lib/domain/categories";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { positiveBadgeCount } from "@/lib/domain/badge-count";
import { vendorHomeCaption } from "@/lib/domain/vendor-home-caption";
import { VendorHomeLegal } from "@/components/wedding/vendor-home-legal";

const SHORTCUTS: ReadonlyArray<{ href: string; label: string; icon: string; badge?: "messages" | "dossiers" }> = [
  { href: "/mariages", label: "Mariages", icon: "calendar" },
  { href: "/dossiers", label: "Devis & factures", icon: "invoice", badge: "dossiers" },
  { href: "/messages", label: "Messages", icon: "message", badge: "messages" },
  { href: "/espace/rendez-vous", label: "Agenda", icon: "clock" },
  { href: "/galerie", label: "Galerie", icon: "image" },
];

export function VendorHomeScreen({
  name,
  category,
  trial = null,
  unread = 0,
  messagesUnread = 0,
  dossiersPending = 0,
  photoSrc = null,
  photoAlt = "Photo du prestataire",
  vendorId = null,
  userId = null,
  customHero = false,
  writesLocked = false,
  brief = [],
  briefEmpty = false,
  deliveryInfo = "Galeries",
  comptaInfo = "Encaissements",
  marketingInfo = "Publications et avis",
  settingsInfo = "Compte et préférences",
}: {
  name: string;
  upcomingCount?: number;
  weddingId?: string | null;
  category: VendorCategory | null;
  nextLabel?: string;
  weekendLabel?: string;
  seasonInfo?: string;
  dossierInfo?: string;
  deliveryInfo?: string;
  comptaInfo?: string;
  marketingInfo?: string;
  settingsInfo?: string;
  brief?: string[];
  briefEmpty?: boolean;
  trial?: string | null;
  unread?: number;
  messagesUnread?: number;
  dossiersPending?: number;
  photoSrc?: string | null;
  photoAlt?: string;
  vendorId?: string | null;
  userId?: string | null;
  customHero?: boolean;
  writesLocked?: boolean;
}) {
  const role = category && isVendorCategory(category) ? categoryLabel(category) : "Prestataire";
  const empty = briefEmpty || brief.length === 0;
  const lines = brief.length > 0 ? brief : ["Aucun mariage à venir pour le moment."];
  const rows = [
    { href: "/livraisons", label: "Livraison", detail: deliveryInfo, icon: "delivery" },
    { href: "/comptabilite", label: "Compta", detail: comptaInfo, icon: "compta" },
    { href: "/marketing", label: "Marketing", detail: marketingInfo, icon: "marketing" },
    { href: "/reglages", label: "Réglages", detail: settingsInfo, icon: "settings" },
  ] as const;
  const badges = { messages: messagesUnread, dossiers: dossiersPending };

  return (
    <div className="mqv mqv-home">
      <DeskTrial text={trial} />
      <div className="mqv-shell">
        <DeskTop unread={unread} />
        <h1 className="mqv-hello">Bonjour {name}</h1>
        <p className="mqv-caption">{vendorHomeCaption(role)}</p>
        <div className="mqv-main">
          <section className="mqv-hero">
            <HeroPhotoControl
              vendorId={vendorId}
              userId={userId}
              photoSrc={photoSrc}
              photoAlt={photoSrc ? photoAlt : "Photo de mariage par défaut"}
              customHero={customHero}
              writesLocked={writesLocked}
            />
            <nav className="mqv-shortcuts" aria-label="Raccourcis">
              {SHORTCUTS.map((item) => {
                const count = item.badge ? positiveBadgeCount(badges[item.badge]) : null;
                return (
                  <Link
                    key={item.label}
                    className="mqv-shortcut"
                    href={item.href}
                    aria-label={count ? `${item.label}, ${count} en attente` : item.label}
                  >
                    <span className="mqv-shortcut-icon">
                      <ShortcutIcon name={item.icon} />
                      {count ? <span className="mqv-shortcut-badge">{count > 9 ? "9+" : count}</span> : null}
                    </span>
                    <span className="mqv-shortcut-label">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </section>
          <div className="mqv-col">
            <aside className={`mqv-brief${empty ? " is-empty" : ""}`} aria-label="Point du matin">
              <p className="mqv-brief-label">Point du matin</p>
              <p>
                {lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
              {empty ? (
                <Link className="mqv-brief-action" href="/espace/mariages/nouveau">
                  Ajoutez votre premier mariage
                </Link>
              ) : null}
            </aside>
            <nav className="mqv-side" aria-label="Rubriques">
              {rows.map((item) => (
                <Link key={item.label} className="mqv-row" href={item.href}>
                  <ShortcutIcon name={item.icon} />
                  <span className="mqv-row-title">{item.label}</span>
                  <span className="mqv-row-detail">{item.detail}</span>
                  <ChevronIcon />
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <VendorHomeLegal />
      </div>
    </div>
  );
}
