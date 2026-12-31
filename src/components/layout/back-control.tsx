"use client";

import Link from "next/link";
import { useUnsavedChanges } from "@/components/layout/unsaved-changes";

export function BackControl({ fallback, label }: { fallback: string; label: string }) {
  const { confirmLeave } = useUnsavedChanges();
  return (
    <Link
      href={fallback}
      className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium transition active:scale-[0.98] hover:bg-ink/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      onClick={(event) => {
        if (!confirmLeave(fallback)) event.preventDefault();
      }}
    >
      ‹ {label}
    </Link>
  );
}
