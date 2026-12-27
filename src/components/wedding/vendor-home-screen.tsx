import Image from "next/image";
import Link from "next/link";
import {
  Calculator,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Flower2,
  Folder,
  Image as ImageIcon,
  Landmark,
  Megaphone,
  MessageCircle,
  Music,
  Settings,
  Sparkles,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { VendorAssistantEntry } from "@/components/assistant/vendor-assistant-entry";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { PhotographerAgentEntry } from "@/components/wedding/photographer-agent-entry";
import { isPhotoTrade } from "@/lib/domain/agent-preview";
import type { VendorCategory } from "@/lib/domain/categories";
import { vendorHomeModel, type VendorHomeIcon } from "@/lib/domain/vendor-space";

const ICONS: Record<VendorHomeIcon, LucideIcon> = {
  messages: MessageCircle,
  quotes: FileText,
  documents: Folder,
  day: Clock,
  gallery: ImageIcon,
  music: Music,
  guests: Utensils,
  flowers: Flower2,
  weddings: CalendarDays,
  payments: Wallet,
  settings: Settings,
  groups: Users,
  info: FileText,
  agent: Sparkles,
  urssaf: Landmark,
  compta: Calculator,
  marketing: Megaphone,
};

export function VendorHomeScreen({
  name,
  upcomingCount,
  quoteDetail,
  weddingId,
  category,
}: {
  name: string;
  upcomingCount: number;
  quoteDetail: string;
  weddingId: string | null;
  category: VendorCategory | null;
}) {
  const model = vendorHomeModel({ category, weddingId, upcomingCount, quoteDetail });

  return (
    <div className="rl-couple rl-vendor-home">
      <header className="rl-couple-header">
        <Link href="/espace" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
      </header>
      <p className="rl-vendor-space">{model.spaceTitle}</p>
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
            {model.shortcuts.map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <Link key={item.label} href={item.href} className="rl-couple-shortcut">
                  <span className="rl-couple-shortcut-icon">
                    <Icon strokeWidth={1.5} aria-hidden />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </section>
        <nav className="rl-couple-list" aria-label={model.spaceTitle}>
          {isPhotoTrade(category) ? <PhotographerAgentEntry /> : <VendorAssistantEntry weddingId={weddingId} />}
          {model.rows
            .filter((item) => !(isPhotoTrade(category) && item.label === "Agent"))
            .map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <Link key={item.label} href={item.href} className="rl-couple-row">
                  <Icon className="rl-couple-row-icon" strokeWidth={1.5} aria-hidden />
                  <span className="rl-couple-row-copy">
                    <span className="rl-couple-row-title">{item.label}</span>
                    <span className="rl-couple-row-detail">{item.detail}</span>
                  </span>
                  <ChevronRight className="rl-couple-row-chevron" strokeWidth={1.5} aria-hidden />
                </Link>
              );
            })}
        </nav>
      </div>
    </div>
  );
}
