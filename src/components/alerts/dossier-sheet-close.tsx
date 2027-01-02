"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function DossierSheetClose() {
  const path = usePathname() ?? "";
  const params = useSearchParams();
  const open = path === "/dossiers" && Boolean(params.get("mariage") || params.get("devis") || params.get("fiche") === "1" || params.get("nouveau"));
  if (!open) return null;
  return (
    <Link className="rl-sheet-close" href="/dossiers?vue=couples" aria-label="Fermer">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </Link>
  );
}
