"use client";

import { useState } from "react";
import { presentStoredBrand } from "@/lib/domain/brand";

export function AdminNoticeBell({ notices, startOpen = false }: { notices: { id: string; body: string }[]; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const count = notices.length;
  return (
    <div className="relative">
      <button
        type="button"
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-ink/[0.05]"
        aria-label={count > 0 ? `Inscriptions, ${count} nouvelle${count > 1 ? "s" : ""}` : "Inscriptions"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5L6 16Z" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {count > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent" aria-hidden="true" /> : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-[12px] border border-line bg-paper p-4 text-ink shadow-[0_8px_24px_rgba(18,20,23,0.06)]">
          <p className="text-sm font-medium">Inscriptions</p>
          {count === 0 ? (
            <p className="mt-2 text-sm text-muted">Aucun nouveau compte.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {notices.map((notice) => (
                <li key={notice.id} className="text-sm leading-6">
                  {presentStoredBrand(notice.body)}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
