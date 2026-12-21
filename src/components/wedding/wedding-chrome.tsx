"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { appPath } from "@/lib/domain/app-path";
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
  const path = appPath(usePathname() ?? "");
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
      {null}
      {readOnly ? (
        <p className="mb-4 rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-muted">Lecture seule.</p>
      ) : null}
      {children}
    </div>
  );
}
