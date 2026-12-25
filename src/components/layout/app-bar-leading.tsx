"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { BackControl } from "@/components/layout/back-control";
import { backTarget } from "@/lib/domain/chrome";

export function AppBarLeading({
  signedIn,
  role,
  actingAsCouple,
}: {
  signedIn: boolean;
  role: "vendor" | "couple" | null;
  actingAsCouple: boolean;
}) {
  const path = usePathname() ?? "";
  const back = backTarget(path, role, actingAsCouple);
  if (back) return <BackControl href={back.href} label={back.label} />;
  return (
    <Link href={signedIn ? "/espace" : "/"} className="shrink-0 text-ink" aria-label="Ringlink">
      <Logo />
    </Link>
  );
}
