import Image from "next/image";
import Link from "next/link";
import { DeskTop, DeskTrial } from "@/components/vendor/desk-chrome";
import { ChevronIcon, ShortcutIcon } from "@/components/vendor/desk-icons";
import type { VendorCategory } from "@/lib/domain/categories";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";

const SHORTCUTS: ReadonlyArray<{ href: string; label: string; icon: string; primary?: boolean }> = [
  { href: "/mariages", label: "Mariages", icon: "calendar", primary: true },
  { href: "/dossiers", label: "Devis & factures", icon: "invoice" },
  { href: "/messages", label: "Messages", icon: "message" },
  { href: "/espace/rendez-vous", label: "Agenda", icon: "clock" },
  { href: "/galerie", label: "Galerie", icon: "image" },
];

export function VendorHomeScreen({
  name,
  category,
  trial = null,
  unread = 0,
  photoSrc = null,
  photoAlt = "Photo du prestataire",
  brief = [],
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
  trial?: string | null;
  unread?: number;
  photoSrc?: string | null;
  photoAlt?: string;
}) {
  const role = category && isVendorCategory(category) ? categoryLabel(category) : "Prestataire";
  const lines = brief.length > 0 ? brief : ["Aucun mariage à venir pour le moment."];
  const rows = [
    { href: "/livraisons", label: "Livraison", detail: deliveryInfo, icon: "delivery" },
    { href: "/comptabilite", label: "Compta", detail: comptaInfo, icon: "compta" },
    { href: "/marketing", label: "Marketing", detail: marketingInfo, icon: "marketing" },
    { href: "/reglages", label: "Réglages", detail: settingsInfo, icon: "settings" },
  ] as const;

  return (
    <div className="mqv mqv-home">
      <DeskTrial text={trial} />
      <div className="mqv-shell">
        <DeskTop unread={unread} />
        <p className="mqv-kicker">{role}</p>
        <h1 className="mqv-hello">Bonjour {name}</h1>
        <div className="mqv-main">
          <section className="mqv-hero">
            <div className={`mqv-photo${photoSrc ? "" : " is-empty"}`}>
              {photoSrc ? (
                <Image src={photoSrc} alt={photoAlt} fill sizes="(max-width: 899px) 100vw, 58vw" quality={85} preload />
              ) : (
                <Link className="mqv-photo-empty" href="/espace/profil">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <circle cx="8.5" cy="10" r="1.5" />
                    <path d="M21 16l-5-5-4 4-2-2-5 5" />
                  </svg>
                  <span>Ajouter votre photo</span>
                </Link>
              )}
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
                {lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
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
      </div>
    </div>
  );
}
