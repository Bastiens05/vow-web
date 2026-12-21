"use client";

import { useId, useState } from "react";
import { signOut } from "@/server/actions/auth";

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
        className="inline-flex min-h-10 items-center rounded-full border border-line bg-paper px-3 text-sm font-medium text-ink md:hidden"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        Compte
      </button>
      {open ? (
        <div id={menuId} className="absolute right-0 top-12 z-50 w-52 rounded-2xl border border-line bg-paper p-2 shadow-[var(--vow-shadow)] md:hidden">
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
