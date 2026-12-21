"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { signOut } from "@/server/actions/auth";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  return (
    <div className="relative">
      <form action={signOut} className="hidden md:block">
        <button
          type="submit"
          className="inline-flex min-h-10 items-center rounded-full border border-line bg-paper px-3 text-sm font-medium text-ink"
        >
          Se déconnecter
        </button>
      </form>
      <button
        type="button"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink md:hidden"
        aria-label="Compte"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5.5 19c1.2-3 3.4-4.5 6.5-4.5s5.3 1.5 6.5 4.5" />
        </svg>
      </button>
      {open ? (
        <div id={menuId} className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-line bg-paper p-2 shadow-[var(--vow-shadow)] md:hidden">
          <Link href="/reglages" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink" onClick={() => setOpen(false)}>
            Profil / Réglages
          </Link>
          <div className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium text-ink">
            <span>Thème</span>
            <ThemeToggle />
          </div>
          <form action={signOut}>
            <button type="submit" className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-medium text-ink">
              Se déconnecter
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
