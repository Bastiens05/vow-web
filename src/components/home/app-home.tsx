import Link from "next/link";
import {
  Camera,
  Clock,
  Folder,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
  ListChecks,
  LayoutGrid,
  CircleHelp,
  type LucideIcon,
} from "lucide-react";
import type { HomeApp, HomeAppId } from "@/lib/domain/home-apps";
import { countdownLabel } from "@/lib/domain/next-actions";

const ICONS: Record<HomeAppId, LucideIcon> = {
  guests: Users,
  seating: LayoutGrid,
  diets: UtensilsCrossed,
  budget: Wallet,
  planning: ListChecks,
  day: Clock,
  music: Music,
  places: MapPin,
  documents: Folder,
  questions: CircleHelp,
  shots: Camera,
  beauty: Sparkles,
  messages: MessageCircle,
  vendors: Users,
};

export function AppHome({
  days,
  next,
  weather,
  apps,
}: {
  days: number | null;
  next: { label: string; href: string } | null;
  weather: string | null;
  apps: HomeApp[];
}) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <section className="rounded-[28px] bg-[#121110] px-6 pb-8 pt-[max(1.75rem,env(safe-area-inset-top))] text-[#f7f3ec]">
        <p className="text-xs uppercase tracking-[0.18em] text-[#f7f3ec]/60">Jour J</p>
        <p className="mt-3 text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl">{countdownLabel(days)}</p>
        {next ? (
          <Link
            href={next.href}
            className="mt-6 inline-flex min-h-12 items-center rounded-full bg-white/10 px-5 text-base font-medium active:opacity-70"
          >
            {next.label}
          </Link>
        ) : (
          <p className="mt-6 text-base text-[#f7f3ec]/70">Rien d&apos;urgent.</p>
        )}
        {weather ? <p className="mt-4 text-base text-[#f7f3ec]/70">{weather}</p> : null}
      </section>
      {apps.length === 0 ? (
        <p className="mt-10 text-center text-base text-muted">Aucune app pour ce métier.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-3 gap-x-2 gap-y-8 sm:grid-cols-4">
          {apps.map((app) => {
            const Icon = ICONS[app.id];
            return (
              <li key={app.id}>
                <Link href={app.href} className="flex flex-col items-center gap-2 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                  <span className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-[22px] bg-paper text-accent shadow-[var(--vow-shadow)]">
                    <Icon className="h-7 w-7" strokeWidth={1.5} aria-hidden />
                    {app.badge > 0 ? (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-medium text-ivory">
                        {app.badge > 9 ? "9+" : app.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-[5.5rem] text-center text-[13px] leading-4 text-ink">{app.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
