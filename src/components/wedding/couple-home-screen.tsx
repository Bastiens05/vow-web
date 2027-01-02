import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  MessageSquare,
  Shield,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { NotificationBell } from "@/components/alerts/notification-bell";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";

type Shortcut = { href: string; label: string; icon: LucideIcon };
type Row = { href: string; label: string; detail: string; icon: LucideIcon; desktopOnly?: boolean };

export function CoupleHomeScreen({
  weddingId,
  partnerOne,
  partnerTwo,
  weddingDate,
  venueName,
  pendingQuotes,
  unread = 0,
}: {
  weddingId: string;
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string | null;
  venueName: string;
  pendingQuotes: number;
  unread?: number;
}) {
  const names = weddingTitle(partnerOne, partnerTwo);
  const dateLabel = formatLongDate(weddingDate);
  const base = `/mariage/${weddingId}`;
  const shortcuts: Shortcut[] = [
    { href: `${base}/messages`, label: "Messages", icon: MessageCircle },
    { href: `${base}/equipe`, label: "Prestataires", icon: MessageSquare },
    { href: `${base}/documents`, label: "Documents", icon: FileText },
    { href: `${base}/jour`, label: "Jour J", icon: Clock },
  ];
  const quoteDetail =
    pendingQuotes <= 0 ? "Aucun devis en attente" : pendingQuotes === 1 ? "1 devis à valider" : `${pendingQuotes} devis à valider`;
  const rows: Row[] = [
    { href: `${base}/deroulement`, label: "Déroulé", detail: dateLabel, icon: CalendarDays },
    { href: `${base}/documents`, label: "Devis et documents", detail: quoteDetail, icon: FileText },
    { href: `${base}/pratique`, label: "Lieux & accès", detail: venueName || "Lieu à préciser", icon: MapPin },
    { href: `${base}/coffre`, label: "Coffre-fort", detail: "Pièces utiles", icon: Shield },
    { href: `${base}/livraison`, label: "Galerie", detail: "Photos livrées, sélection et album", icon: ImageIcon },
    { href: `${base}/avis`, label: "Avis", detail: "Publier un avis sur un prestataire", icon: MessageSquare },
    { href: "/reglages", label: "Notre compte", detail: "Préférences", icon: UserRound },
  ];

  return (
    <div className="rl-couple">
      <header className="rl-couple-header">
        <Link href="/espace" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
        <NotificationBell initialUnread={unread} variant="couple" />
      </header>
      <p className="rl-couple-hello">Bonjour {names}</p>
      <div className="rl-couple-main">
        <section className="rl-couple-hero">
          <div className="rl-couple-photo">
            <Image
              src="/hero/couple-card.jpg"
              alt=""
              fill
              preload
              quality={85}
              sizes="(max-width: 899px) 100vw, 52vw"
              className="rl-couple-photo-img"
            />
            <div className="rl-couple-photo-veil" />
            <div className="rl-couple-photo-caption">
              <h1>{names}</h1>
              <p>{dateLabel}</p>
            </div>
          </div>
          <nav className="rl-couple-shortcuts" aria-label="Raccourcis">
            {shortcuts.map((item) => (
              <Link key={item.label} href={item.href} className="rl-couple-shortcut">
                <span className="rl-couple-shortcut-icon">
                  <item.icon strokeWidth={1.5} aria-hidden />
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </section>
        <nav className="rl-couple-list" aria-label="Mariage">
          {rows.map((item) => (
            <Link key={item.label} href={item.href} className={item.desktopOnly ? "rl-couple-row rl-couple-row-desktop" : "rl-couple-row"}>
              <item.icon className="rl-couple-row-icon" strokeWidth={1.5} aria-hidden />
              <span className="rl-couple-row-copy">
                <span className="rl-couple-row-title">{item.label}</span>
                <span className="rl-couple-row-detail">{item.detail}</span>
              </span>
              <ChevronRight className="rl-couple-row-chevron" strokeWidth={1.5} aria-hidden />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
