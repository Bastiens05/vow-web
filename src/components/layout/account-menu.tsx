"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { signOut } from "@/server/actions/auth";

export function AccountMenu({ vaultHref }: { vaultHref: string }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex h-10 items-center justify-center rounded-full px-2 text-sm font-medium text-ink"
        aria-label="Menu compte"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      </button>
      {open ? (
        <div id={menuId} className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-line bg-paper p-2 shadow-[var(--vow-shadow)]">
          <Link href={vaultHref} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink" onClick={() => setOpen(false)}>
            Coffre-fort
          </Link>
          <Link href="/abonnement" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink" onClick={() => setOpen(false)}>
            Abonnement
          </Link>
          <Link href="/reglages" className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-ink" onClick={() => setOpen(false)}>
            Réglages
          </Link>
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
