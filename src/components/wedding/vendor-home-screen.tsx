import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Folder,
  Image as ImageIcon,
  MessageCircle,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { VendorAssistantEntry } from "@/components/assistant/vendor-assistant-entry";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";

type Shortcut = { href: string; label: string; icon: LucideIcon };
type Row = { href: string; label: string; detail: string; icon: LucideIcon };

export function VendorHomeScreen({
  name,
  upcomingCount,
  quoteDetail,
  weddingId,
}: {
  name: string;
  upcomingCount: number;
  quoteDetail: string;
  weddingId: string | null;
}) {
  const shortcuts: Shortcut[] = [
    { href: "/messages", label: "Messages", icon: MessageCircle },
    { href: "/mariages", label: "Devis", icon: FileText },
    { href: "/coffre-fort", label: "Documents", icon: Folder },
    { href: weddingId ? `/mariage/${weddingId}/jour` : "/mariages", label: "Jour J", icon: Clock },
  ];
  const rows: Row[] = [
    {
      href: "/mariages",
      label: "Prochains mariages",
      detail: upcomingCount <= 0 ? "Aucun mariage à venir" : upcomingCount === 1 ? "1 mariage à venir" : `${upcomingCount} mariages à venir`,
      icon: CalendarDays,
    },
    { href: "/mariages", label: "Devis & factures", detail: quoteDetail, icon: FileText },
    { href: "/tresorerie", label: "Paiements", detail: "Encaissements et factures", icon: Wallet },
    { href: "/coffre-fort", label: "Galerie", detail: "Photos à livrer", icon: ImageIcon },
    { href: "/reglages", label: "Administratif", detail: "Compte et préférences", icon: Settings },
  ];

  return (
    <div className="rl-couple rl-vendor-home">
      <header className="rl-couple-header">
        <Link href="/espace" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
      </header>
      <p className="rl-couple-hello">Bonjour {name}</p>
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
        <nav className="rl-couple-list" aria-label="Espace prestataire">
          <VendorAssistantEntry weddingId={weddingId} />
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
