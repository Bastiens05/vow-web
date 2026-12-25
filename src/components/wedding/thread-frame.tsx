"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Plein écran mobile, collé au-dessus du clavier et de la barre. */
export function ThreadFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    const viewport = window.visualViewport;
    if (!node) return;
    const apply = () => {
      const wide = window.matchMedia("(min-width: 768px)").matches;
      if (wide) {
        node.style.top = "";
        node.style.height = "";
        node.style.left = "";
        node.style.right = "";
        node.style.bottom = "";
        return;
      }
      const view = viewport ?? { height: document.documentElement.clientHeight, offsetTop: 0 };
      const keyboard = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      const tab = document.querySelector("[data-vow-tabbar]");
      const tabBox = tab instanceof HTMLElement && keyboard < 80 ? tab.getBoundingClientRect() : null;
      const tabClearance = tabBox ? Math.max(0, view.height + view.offsetTop - tabBox.top) + 8 : 0;
      node.style.left = "0px";
      node.style.right = "0px";
      node.style.top = `${view.offsetTop}px`;
      node.style.bottom = "auto";
      node.style.height = `${Math.max(240, view.height - tabClearance)}px`;
      node.dataset.keyboard = keyboard >= 80 ? "open" : "closed";
    };
    apply();
    viewport?.addEventListener("resize", apply);
    viewport?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    return () => {
      viewport?.removeEventListener("resize", apply);
      viewport?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);
  return (
    <div ref={ref} data-vow-thread className="fixed z-30 flex h-dvh min-h-0 flex-col overflow-hidden bg-ivory text-ink md:static md:z-auto md:h-full md:overflow-visible">
      {children}
    </div>
  );
}
