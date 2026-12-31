"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { weddingHeaderMode, weddingHomeLink } from "@/lib/domain/wedding-header";

export function WeddingChrome({
  id,
  coupleView,
  weddings,
  title,
  dateLabel,
  venue,
  fullNames,
  roleLine,
  children,
}: {
  id: string;
  coupleView: boolean;
  weddings: { id: string; title: string; date: string; isDemo: boolean }[];
  title: string;
  dateLabel: string;
  place: string;
  venue: string;
  fullNames: string;
  roleLine: string;
  figure: string;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const mode = weddingHeaderMode(path, id);
  const home = weddingHomeLink(path, id);
  if (mode === "hero") {
    return <>{children}</>;
  }
  const homeLink = home ? (
    <Link
      href={home}
      className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium transition hover:bg-ink/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.98]"
    >
      ‹ Retour au mariage
    </Link>
  ) : null;
  return (
    <div className={`mx-auto w-full min-w-0 max-w-6xl overflow-x-hidden px-4 sm:px-6 ${mode === "thread" ? "py-3 sm:py-4" : "py-8 sm:py-12"}`}>
      <RealtimeRefresh
        channel={`wedding-link-${id}`}
        subscriptions={[
          { table: "wedding_members", event: "INSERT", filter: `wedding_id=eq.${id}` },
          { table: "invitations", event: "*", filter: `wedding_id=eq.${id}` },
        ]}
      />
      {coupleView ? (
        homeLink ? (
          <div className={`-mx-4 mb-4 border-b border-line bg-paper px-2 py-1 md:mx-0 md:rounded-2xl md:border md:px-1 ${mode === "thread" ? "relative z-10" : "sticky top-14 z-20 backdrop-blur md:top-0"}`}>
            {homeLink}
          </div>
        ) : null
      ) : (
        <div className="sticky top-14 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b border-line bg-paper/80 px-2 py-2 backdrop-blur md:top-0 md:mx-0 md:min-h-16 md:flex-nowrap md:rounded-2xl md:border md:py-0 md:pl-1 md:pr-40">
          {homeLink}
          <WeddingSwitcher currentId={id} weddings={weddings} />
          <p className="min-w-0 flex-1 truncate text-sm text-muted">{title}</p>
        </div>
      )}
      {mode === "thread" ? null : (
        <header className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-accent">{dateLabel}</p>
          <h1 className="mt-2 text-5xl tracking-tight text-ink sm:text-6xl">{title}</h1>
          {fullNames ? <p className="mt-2 text-sm text-muted">{fullNames}</p> : null}
          <p className="mt-2 text-sm text-muted">{venue}</p>
          {roleLine ? <p className="mt-3 text-sm font-medium">{roleLine}</p> : null}
        </header>
      )}
      {children}
    </div>
  );
}
