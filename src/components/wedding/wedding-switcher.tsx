"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatLongDate, todayIso } from "@/lib/domain/format";
import { countdownLabel, daysUntil } from "@/lib/domain/next-actions";

export function WeddingSwitcher({
  currentId,
  weddings,
}: {
  currentId: string;
  weddings: Array<{ id: string; title: string; date: string; isDemo: boolean }>;
  embedded?: boolean;
}) {
  const path = usePathname() ?? "";
  const rest = path.startsWith(`/mariage/${currentId}`) ? path.slice(`/mariage/${currentId}`.length) : "";
  const current = weddings.find((wedding) => wedding.id === currentId);
  const [open, setOpen] = useState(false);
  const today = todayIso();
  return (
    <>
      <button
        type="button"
        className="flex h-9 max-w-[16rem] items-center gap-1 text-base font-medium tracking-[-0.01em] text-ink"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="truncate">{current?.title ?? "Mariage"}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
      </button>
      {open ? (
        <div className="fixed inset-0 z-[80]">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Fermer la liste des mariages" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Vos mariages"
            className="absolute inset-x-0 top-0 rounded-b-3xl bg-paper px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] text-ink shadow-[var(--vow-shadow)] lg:inset-x-auto lg:left-1/2 lg:w-[420px] lg:-translate-x-1/2 lg:rounded-3xl lg:pt-5"
          >
            <div className="mx-auto w-full max-w-3xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[22px] font-medium tracking-[-0.01em]">Vos mariages</p>
              <button type="button" className="text-lg text-muted" aria-label="Fermer" onClick={() => setOpen(false)}>
                ⌃
              </button>
            </div>
            <ul>
              {weddings.map((wedding) => (
                <li key={wedding.id} className="border-b border-line">
                  <Link
                    href={`/mariage/${wedding.id}${rest}`}
                    className="flex min-h-[4.75rem] items-center gap-4 py-3"
                    onClick={() => setOpen(false)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-medium tracking-[-0.01em]">{wedding.title}</span>
                      <span className="mt-1 block text-[13px] text-muted">
                        {formatLongDate(wedding.date)} · {countdownLabel(daysUntil(wedding.date, today))}
                        {wedding.isDemo ? " · Démo" : ""}
                      </span>
                    </span>
                    <img src="/images/fond-chateau-mariage.webp" alt="" className="h-14 w-20 rounded-xl object-cover" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/espace/mariages/nouveau" className="flex min-h-12 items-center text-[16px] font-medium" onClick={() => setOpen(false)}>
              + Nouveau mariage
            </Link>
            <Link href="/dashboard?all=1" className="flex min-h-10 items-center text-[13px] text-muted" onClick={() => setOpen(false)}>
              Tous les mariages
            </Link>
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-ink/25" aria-hidden />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
