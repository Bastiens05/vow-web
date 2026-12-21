"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isDayModePath, isImmersivePath, isPublicPath, isRinglinkQuietPath } from "@/lib/domain/chrome";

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
      const root = document.documentElement;
      const gap = root.getAttribute("data-vendor-space") === "true" ? 28 : 12;
      root.style.setProperty("--vow-tab-height", `${height}px`);
      root.style.setProperty(
        "--vow-tab-clearance",
        height === 0 ? "0px" : `calc(${height}px + env(safe-area-inset-bottom, 0px) + ${gap}px)`,
      );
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
  useEffect(() => {
    const root = document.documentElement;
    const typing = (node: EventTarget | null) => {
      if (!(node instanceof HTMLElement)) return false;
      const tag = node.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || node.isContentEditable;
    };
    const sync = () => {
      const viewport = window.visualViewport;
      const keyboard = viewport ? window.innerHeight - viewport.height > 80 : false;
      const open = typing(document.activeElement) || keyboard;
      root.toggleAttribute("data-keyboard", open);
      if (open) {
        root.style.setProperty("--vow-tab-clearance", "0px");
        return;
      }
      const nav = document.querySelector("[data-vow-tabbar]");
      if (!(nav instanceof HTMLElement) || nav.getClientRects().length === 0) return;
      const height = Math.ceil(nav.getBoundingClientRect().height);
      const gap = root.getAttribute("data-vendor-space") === "true" ? 28 : 12;
      root.style.setProperty("--vow-tab-height", `${height}px`);
      root.style.setProperty("--vow-tab-clearance", `calc(${height}px + env(safe-area-inset-bottom, 0px) + ${gap}px)`);
    };
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      root.removeAttribute("data-keyboard");
    };
  }, [path]);
  const authDesk = path === "/connexion" || path === "/inscription" || path === "/bienvenue" || path === "/mot-de-passe" || path === "/mot-de-passe-oublie";
  if (isImmersivePath(path) || isRinglinkQuietPath(path) || isDayModePath(path) || (landingOnly && path === "/")) {
    return <main className="min-w-0">{children}</main>;
  }
  if (pub) {
    return (
      <>
      {authDesk ? null : publicHeader}
      <main className="min-w-0">{children}</main>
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
          <main className="vow-tab-clearance min-w-0 pt-[calc(3.5rem+env(safe-area-inset-top,0px))] md:pt-0">{children}</main>
        </div>
      </div>
    </>
  );
}
