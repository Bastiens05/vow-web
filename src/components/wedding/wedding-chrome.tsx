"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { appSectionTitle } from "@/lib/domain/home-apps";
import { weddingHeaderMode, weddingHomeLink } from "@/lib/domain/wedding-header";

export function WeddingChrome({
  id,
  coupleView,
  weddings,
  title,
  dateLabel,
  venue,
  roleLine,
  children,
}: {
  id: string;
  coupleView: boolean;
  weddings: { id: string; title: string; date: string; isDemo: boolean }[];
  title: string;
  dateLabel: string;
  venue: string;
  roleLine: string;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const mode = weddingHeaderMode(path, id);
  const home = weddingHomeLink(path, id);
  const section = path.slice(`/mariage/${id}/`.length).split("/")[0]?.split("?")[0] ?? "";
  const sectionTitle = appSectionTitle(section) ?? title;
  const homeLink = home ? (
    <header className="sticky top-0 z-20 -mx-4 mb-6 flex min-h-14 items-center gap-3 border-b border-line bg-ivory/90 px-2 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:-mx-6 md:top-16">
      <Link href={home} className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium active:opacity-70">
        ‹ Accueil
      </Link>
      <h1 className="min-w-0 flex-1 truncate text-base font-medium">{sectionTitle}</h1>
    </header>
  ) : null;
  return (
    <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 ${mode === "thread" ? "py-3 sm:py-4" : "py-4 sm:py-8 lg:py-10"}`}>
      <RealtimeRefresh
        channel={`wedding-link-${id}`}
        subscriptions={[
          { table: "wedding_members", event: "INSERT", filter: `wedding_id=eq.${id}` },
          { table: "invitations", event: "*", filter: `wedding_id=eq.${id}` },
        ]}
      />
      {homeLink}
      {!coupleView && !home ? (
        <div className="mb-3 hidden md:block">
          <WeddingSwitcher currentId={id} weddings={weddings} />
        </div>
      ) : null}
      {mode === "thread" || mode === "quiet" ? null : (
        <header className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-accent">{dateLabel}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1>
          {venue ? <p className="mt-2 text-sm text-muted">{venue}</p> : null}
          {roleLine ? <p className="mt-3 text-sm font-medium">{roleLine}</p> : null}
        </header>
      )}
      {children}
    </div>
  );
}
