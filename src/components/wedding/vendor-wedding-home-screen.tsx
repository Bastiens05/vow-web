import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Flower2,
  Folder,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Music,
  Settings,
  Shield,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { VendorAssistantEntry } from "@/components/assistant/vendor-assistant-entry";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { PhotographerAgentEntry } from "@/components/wedding/photographer-agent-entry";
import { isPhotoTrade } from "@/lib/domain/agent-preview";
import type { VendorCategory } from "@/lib/domain/categories";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { vendorSpaceTitle, vendorWeddingTradeRow, type VendorHomeIcon } from "@/lib/domain/vendor-space";

type Shortcut = { href: string; label: string; icon: LucideIcon };
type Row = { href: string; label: string; detail: string; icon: LucideIcon };

const TRADE_ICONS: Partial<Record<VendorHomeIcon, LucideIcon>> = {
  gallery: ImageIcon,
  music: Music,
  guests: Utensils,
  flowers: Flower2,
  info: FileText,
  groups: Users,
};

export function VendorWeddingHomeScreen({
  weddingId,
  partnerOne,
  partnerTwo,
  weddingDate,
  venueName,
  category,
}: {
  weddingId: string;
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string;
  venueName: string;
  category: VendorCategory | null;
}) {
  const names = weddingTitle(partnerOne, partnerTwo);
  const dateLabel = formatLongDate(weddingDate);
  const base = `/mariage/${weddingId}`;
  const trade = vendorWeddingTradeRow(category, weddingId);
  const shortcuts: Shortcut[] = [
    { href: `${base}/messages`, label: "Messages", icon: MessageCircle },
    { href: `${base}/devis`, label: "Devis", icon: FileText },
    { href: `${base}/documents`, label: "Documents", icon: Folder },
    { href: `${base}/jour`, label: "Jour J", icon: Clock },
  ];
  const rows: Row[] = [
    { href: `${base}/deroulement`, label: "Déroulé", detail: dateLabel, icon: CalendarDays },
    { href: `${base}/devis`, label: "Devis & factures", detail: "Devis, factures et acomptes", icon: FileText },
    { href: `${base}/documents`, label: "Documents", detail: "Contrats et pièces", icon: Folder },
    { href: `${base}/equipe`, label: "Équipe prestataires", detail: "Contacts du mariage", icon: Users },
    { href: `${base}/pratique`, label: "Lieux & accès", detail: venueName || "Lieu à préciser", icon: MapPin },
    { href: `${base}/coffre`, label: "Coffre-fort", detail: "Pièces utiles", icon: Shield },
    ...(trade
      ? [{ href: trade.href, label: trade.label, detail: trade.detail ?? "Fiche métier", icon: TRADE_ICONS[trade.icon] ?? FileText }]
      : []),
    { href: `${base}/questions`, label: "Questions", detail: "Fiche métier", icon: FileText },
    { href: "/reglages", label: "Administratif", detail: "Compte et préférences", icon: Settings },
  ];

  return (
    <div className="rl-couple rl-vendor-wedding">
      <header className="rl-couple-header">
        <Link href="/espace" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
      </header>
      <p className="rl-vendor-space">{vendorSpaceTitle(category)}</p>
      <p className="rl-vendor-back">
        <Link href="/mariages">Mariages</Link>
      </p>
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
          {isPhotoTrade(category) ? <PhotographerAgentEntry /> : <VendorAssistantEntry weddingId={weddingId} />}
          {rows.map((item) => (
            <Link key={item.label} href={item.href} className="rl-couple-row">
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
