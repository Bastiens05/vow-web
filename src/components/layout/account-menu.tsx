"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { signOut } from "@/server/actions/auth";

export function AccountMenu({
  vaultHref = "/coffre-fort",
  role = "vendor",
  name = "Compte",
  email = null,
  weddingHref = "/dashboard?all=1",
}: {
  vaultHref?: string;
  role?: "vendor" | "couple";
  name?: string;
  email?: string | null;
  weddingHref?: string;
}) {
  const [open, setOpen] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "R";
  const items =
    role === "couple"
      ? [
          { href: weddingHref, label: "Mon mariage" },
          { href: vaultHref, label: "Coffre-fort" },
          { href: "/reglages", label: "Réglages" },
        ]
      : [
          { href: "/dashboard?all=1", label: "Mes mariages" },
          { href: "/coffre-fort", label: "Coffre-fort" },
          { href: "/abonnement", label: "Abonnement" },
          { href: "/reglages", label: "Réglages" },
        ];
  return (
    <>
      <button
        type="button"
        className="inline-flex h-10 items-center justify-center rounded-full px-2 text-ink"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      </button>
      {open ? (
        <div className="fixed inset-0 z-[90] bg-[var(--vow-bg)] text-ink lg:bg-black/40">
          <div className="h-full bg-[var(--vow-bg)] lg:ml-auto lg:w-[400px] lg:border-l lg:border-line">
          <header className="grid h-14 grid-cols-[2.5rem_1fr_2.5rem] items-center px-3 pt-[env(safe-area-inset-top)]">
            <button type="button" className="text-2xl leading-none" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
              ‹
            </button>
            <p className="text-center text-[17px] font-medium tracking-[-0.01em]">Menu</p>
            <span />
          </header>
          <Link href="/reglages" className="mx-5 mt-4 flex items-center gap-4" onClick={() => setOpen(false)}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper text-base font-medium">{initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-medium tracking-[-0.01em]">{name}</span>
              {email ? <span className="block truncate text-[13px] text-muted">{email}</span> : null}
            </span>
            <ChevronRight className="h-5 w-5 text-muted" aria-hidden />
          </Link>
          <nav className="mt-6 px-5">
            {items.map((item) => (
              <Link key={item.href} href={item.href} className="flex min-h-14 items-center justify-between border-b border-line text-[17px] font-medium" onClick={() => setOpen(false)}>
                {item.label}
                <ChevronRight className="h-5 w-5 text-muted" aria-hidden />
              </Link>
            ))}
            <form action={signOut}>
              <button type="submit" className="flex min-h-14 w-full items-center text-left text-[17px] font-medium">
                Se déconnecter
              </button>
            </form>
          </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
