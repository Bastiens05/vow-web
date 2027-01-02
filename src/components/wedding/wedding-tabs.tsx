"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WEDDING_TABS, weddingTabId } from "@/lib/domain/wedding-tabs";
import type { TradeTab } from "@/trades/types";

export function WeddingTabs({ weddingId, tabs: tabConfig = WEDDING_TABS }: { weddingId: string; tabs?: readonly TradeTab[] }) {
  const path = usePathname() ?? `/mariage/${weddingId}`;
  const activeTab = weddingTabId(path, weddingId, tabConfig);
  const tabs = tabConfig.map((tab) => ({ ...tab, href: `/mariage/${weddingId}${tab.suffix}` }));
  return (
    <div className="mqv-tabs-wrap">
      <nav className="mqv-tabs" aria-label="Fiche mariage">
        {tabs.map((tab) => (
          <Link key={tab.id} className={`mqv-tab${tab.id === activeTab ? " is-active" : ""}`} href={tab.href}>
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className="mqv-tabs-fade" aria-hidden="true" />
      <WeddingTabMore tabs={tabs} activeTab={activeTab} />
    </div>
  );
}

function WeddingTabMore({
  tabs,
  activeTab,
}: {
  tabs: { id: string; label: string; href: string }[];
  activeTab: string;
}) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setBox({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
    place();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="mqv-tab-more">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        Plus
      </button>
      {open && box
        ? createPortal(
            <div className="mqv-tab-menu is-portal" id={menuId} style={{ top: box.top, right: box.right }}>
              {tabs.map((tab) => (
                <Link key={tab.id} className={tab.id === activeTab ? "is-active" : undefined} href={tab.href} onClick={() => setOpen(false)}>
                  {tab.label}
                </Link>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
