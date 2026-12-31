"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useUnsavedChanges } from "@/components/layout/unsaved-changes";

export function SpaceBackButton({ href }: { href: string }) {
  const { confirmLeave } = useUnsavedChanges();
  return (
    <Link
      href={href}
      className="rl-space-back"
      aria-label="Retour"
      onClick={(event) => {
        if (!confirmLeave(href)) event.preventDefault();
      }}
    >
      <ArrowLeft strokeWidth={1.5} aria-hidden />
    </Link>
  );
}
