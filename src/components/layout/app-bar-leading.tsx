"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, LogoMark } from "@/components/brand/logo";
import { BackControl } from "@/components/layout/back-control";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { backTarget } from "@/lib/domain/chrome";

export function AppBarLeading({
  signedIn,
  role,
  actingAsCouple,
  switcher,
}: {
  signedIn: boolean;
  role: "vendor" | "couple" | null;
  actingAsCouple: boolean;
  switcher: { currentId: string; weddings: { id: string; title: string; date: string; isDemo: boolean }[] } | null;
}) {
  const path = usePathname() ?? "";
  const back = backTarget(path, role, actingAsCouple);
  const weddingHome = /^\/mariage\/[^/?]+\/?$/.test(path);
  if (switcher && weddingHome) {
    return (
      <>
        <Link href="/espace" className="shrink-0" aria-label="VOW">
          <LogoMark className="h-8 w-8" />
        </Link>
        <WeddingSwitcher currentId={switcher.currentId} weddings={switcher.weddings} embedded />
      </>
    );
  }
  if (back) return <BackControl href={back.href} label={back.label} />;
  return (
    <Link href={signedIn ? "/espace" : "/"} className="shrink-0" aria-label="VOW">
      <Logo />
    </Link>
  );
}
