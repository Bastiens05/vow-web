"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPublicPath } from "@/lib/domain/chrome";

export function ChromeFrame({
  publicHeader,
  mobile,
  desktop,
  alerts,
  children,
}: {
  publicHeader: ReactNode;
  mobile: ReactNode;
  desktop: ReactNode;
  alerts: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const pub = isPublicPath(path);
  useEffect(() => {
    document.querySelector("[data-vow-scroll]")?.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let nav: HTMLElement | null = null;
    const apply = () => {
      if (!nav) return;
      const hidden = getComputedStyle(nav).display === "none" || nav.getClientRects().length === 0;
      const height = hidden ? 0 : Math.ceil(nav.getBoundingClientRect().height);
      document.documentElement.style.setProperty("--vow-tab-height", `${height}px`);
    };
    const attach = () => {
      const found = document.querySelector("[data-vow-tabbar]");
      if (!(found instanceof HTMLElement)) return false;
      nav = found;
      apply();
      resizeObserver = new ResizeObserver(apply);
      resizeObserver.observe(found);
      window.addEventListener("resize", apply);
      return true;
    };
    if (!attach()) {
      mutationObserver = new MutationObserver(() => {
        if (attach()) mutationObserver?.disconnect();
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, [path]);
  const authDesk = path === "/connexion" || path === "/inscription" || path === "/bienvenue" || path === "/mot-de-passe" || path === "/mot-de-passe-oublie";
  if (pub) {
    return (
      <>
        <div className={authDesk ? "lg:hidden" : undefined}>{publicHeader}</div>
        <main className={authDesk ? "min-w-0 lg:min-h-dvh" : "min-w-0"}>{children}</main>
      </>
    );
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {mobile}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {desktop}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div id="vow-notice" />
          {alerts}
          <div data-vow-scroll="" className="vow-scroll min-w-0 flex-1">
            <main className="min-w-0">{children}</main>
          </div>
        </div>
      </div>
    </div>
  );
}
