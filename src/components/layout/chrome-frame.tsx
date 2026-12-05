"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isImmersivePath, isPublicPath, isRinglinkQuietPath } from "@/lib/domain/chrome";

export function ChromeFrame({
  landingOnly = false,
  publicHeader,
  mobile,
  desktop,
  alerts,
  children,
}: {
  landingOnly?: boolean;
  publicHeader: ReactNode;
  mobile: ReactNode;
  desktop: ReactNode;
  alerts: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const pub = isPublicPath(path);
  useEffect(() => {
    window.scrollTo(0, 0);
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
  if (isImmersivePath(path) || isRinglinkQuietPath(path) || (landingOnly && path === "/")) {
    return <main className="min-w-0">{children}</main>;
  }
  if (pub) {
    return (
      <>
        <div className={authDesk ? "lg:hidden" : undefined}>{publicHeader}</div>
        <main className={authDesk ? "min-w-0 lg:min-h-dvh" : "min-w-0"}>{children}</main>
      </>
    );
  }
  return (
    <>
      {mobile}
      <div className="md:flex md:min-h-dvh">
        {desktop}
        <div className="min-w-0 md:flex-1">
          <div id="vow-notice" />
          {alerts}
          <main className="vow-tab-clearance min-w-0">{children}</main>
        </div>
      </div>
    </>
  );
}
