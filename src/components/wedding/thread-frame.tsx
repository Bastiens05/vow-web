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
        return;
      }
      const view = viewport ?? { height: document.documentElement.clientHeight, offsetTop: 0 };
      const keyboard = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      const tab = document.querySelector("[data-vow-tabbar]");
      const tabBox = tab instanceof HTMLElement && keyboard < 8 ? tab.getBoundingClientRect() : null;
      const tabClearance = tabBox ? Math.max(0, window.innerHeight - tabBox.top) + 12 : 0;
      node.style.left = "0px";
      node.style.right = "0px";
      node.style.top = `${view.offsetTop}px`;
      node.style.height = `${Math.max(0, view.height - tabClearance)}px`;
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
    <div ref={ref} data-vow-thread className="fixed z-30 flex h-dvh min-h-0 flex-col bg-ivory md:static md:z-auto md:h-full">
      {children}
    </div>
  );
}
