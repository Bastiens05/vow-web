"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { BackControl } from "@/components/layout/back-control";
import { appSectionTitle } from "@/lib/domain/home-apps";
import { backTarget } from "@/lib/domain/chrome";
import { weddingHeaderMode, weddingHomeLink } from "@/lib/domain/wedding-header";

export function WeddingChrome({
  id,
  coupleView,
  weddings,
  title,
  dateLabel,
  venue,
  roleLine,
  inviteHref = null,
  readOnly = false,
  children,
}: {
  id: string;
  coupleView: boolean;
  weddings: { id: string; title: string; date: string; isDemo: boolean }[];
  title: string;
  dateLabel: string;
  venue: string;
  roleLine: string;
  inviteHref?: string | null;
  readOnly?: boolean;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  if (path.endsWith("/jour-j") || path.includes("/echange/")) {
    return <div className="min-h-dvh bg-black text-ink">{children}</div>;
  }
  if (path === `/mariage/${id}` || path === `/mariage/${id}/`) {
    return <div className="min-h-dvh bg-[var(--vow-bg)] text-ink">{children}</div>;
  }
  const mode = weddingHeaderMode(path, id);
  const home = weddingHomeLink(path, id);
  const root = path === `/mariage/${id}` || path === `/mariage/${id}/`;
  const showIdentity = root && !coupleView;
  const deskBack = showIdentity ? backTarget(path, "vendor", false) : null;
  const section = path.slice(`/mariage/${id}/`.length).split("/")[0]?.split("?")[0] ?? "";
  const sectionTitle = appSectionTitle(section) ?? title;
  const homeLink = null;
  void home;
  void sectionTitle;
  return (
    <div className={`mx-auto w-full ${mode === "thread" ? "max-w-none px-0 py-0 md:max-w-[1200px] md:px-6 md:py-4" : "max-w-[1200px] px-4 py-4 sm:px-6 sm:py-8 lg:py-10"}`}>
      <RealtimeRefresh
        channel={`wedding-link-${id}`}
        subscriptions={[
          { table: "wedding_members", event: "INSERT", filter: `wedding_id=eq.${id}` },
          { table: "invitations", event: "*", filter: `wedding_id=eq.${id}` },
        ]}
      />
      {homeLink}
      {deskBack ? (
        <div className="mb-4 hidden md:block">
          <BackControl href={deskBack.href} label={deskBack.label} />
        </div>
      ) : null}
      {mode === "thread" || (mode === "quiet" && !showIdentity) ? null : (
        <header className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-accent">{dateLabel}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1>
          {venue ? <p className="mt-2 text-sm text-muted">{venue}</p> : null}
          {roleLine ? <p className="mt-3 text-sm font-medium">{roleLine}</p> : null}
          {!coupleView && !path.endsWith("/messages") ? (
            <Link href={`/mariage/${id}/messages`} className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-ink px-5 text-base font-medium text-ink sm:mr-2 sm:w-auto">
              Message au couple
            </Link>
          ) : null}
          {inviteHref && !root && !path.startsWith(inviteHref) ? (
            <Link href={inviteHref} className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-5 text-base font-medium text-ivory sm:w-auto">
              Inviter le couple
            </Link>
          ) : null}
        </header>
      )}
      {readOnly ? (
        <p className="mb-4 rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-muted">Lecture seule.</p>
      ) : null}
      {children}
    </div>
  );
}
