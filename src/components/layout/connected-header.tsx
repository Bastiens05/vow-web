"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { appPath, weddingIdFromPath } from "@/lib/domain/app-path";
import { appSectionTitle } from "@/lib/domain/home-apps";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";

export type HeaderWedding = {
  id: string;
  partnerOne: string;
  partnerTwo: string;
  date: string;
  isDemo: boolean;
};

export function ConnectedHeader({
  role,
  weddings,
  coupleHomeId,
  fallbackName,
}: {
  role: "vendor" | "couple";
  weddings: HeaderWedding[];
  coupleHomeId: string | null;
  fallbackName: string;
}) {
  const routerPath = usePathname() ?? "";
  const router = useRouter();
  const [raw, setRaw] = useState(routerPath);
  useEffect(() => {
    const sync = () => setRaw(window.location.pathname);
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [routerPath]);
  useEffect(() => {
    if (weddingIdFromPath(window.location.pathname) && weddings.length === 0) router.refresh();
  }, [raw, router, weddings.length]);
  const path = appPath(raw);
  const openedId = weddingIdFromPath(raw);
  const opened = openedId ? weddings.find((wedding) => wedding.id === openedId) ?? null : null;
  const weddingRoot = Boolean(openedId && (path === `/mariage/${openedId}` || path === `/mariage/${openedId}/`));
  const homeHref = role === "couple" && coupleHomeId ? `/mariage/${coupleHomeId}` : "/dashboard?all=1";

  if (opened && weddingRoot) {
    const title = weddingTitle(opened.partnerOne, opened.partnerTwo);
    return (
      <div className="min-w-0">
        {role === "vendor" ? (
          <WeddingSwitcher
            currentId={opened.id}
            weddings={weddings.map((wedding) => ({
              id: wedding.id,
              title: weddingTitle(wedding.partnerOne, wedding.partnerTwo),
              date: wedding.date,
              isDemo: wedding.isDemo,
            }))}
          />
        ) : (
          <p className="truncate text-base font-medium tracking-[-0.01em] text-ink">{title}</p>
        )}
        <p className="truncate text-[12px] font-normal text-muted">{formatLongDate(opened.date)}</p>
      </div>
    );
  }

  const section = openedId ? path.slice(`/mariage/${openedId}/`.length).split("/")[0] ?? "" : "";
  const title = pageTitle(path, section);
  const backHref = opened ? `/mariage/${opened.id}` : homeHref;
  if (!title) {
    return <p className="truncate text-base font-medium tracking-[-0.01em] text-ink">{fallbackName}</p>;
  }
  return (
    <div className="grid w-full grid-cols-[2.5rem_1fr_2.5rem] items-center">
      <Link href={backHref} className="inline-flex min-h-10 items-center text-2xl leading-none text-ink" aria-label="Retour">
        ‹
      </Link>
      <div className="min-w-0 text-center">
        <p className="truncate text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</p>
        {opened ? (
          <p className="truncate text-[12px] text-muted">
            {weddingTitle(opened.partnerOne, opened.partnerTwo)} · {formatLongDate(opened.date)}
          </p>
        ) : null}
      </div>
      <span />
    </div>
  );
}

export function isWeddingHomePath(pathname: string): boolean {
  const path = appPath(pathname);
  const id = weddingIdFromPath(pathname);
  return Boolean(id && (path === `/mariage/${id}` || path === `/mariage/${id}/`));
}

function pageTitle(path: string, section: string): string | null {
  if (path === "/dashboard" || path === "/mariages" || path === "/espace" || path.startsWith("/dashboard?")) return "Tous les mariages";
  if (path === "/messages") return "Messages";
  if (path === "/reglages" || path === "/compte") return "Réglages";
  if (path === "/abonnement") return "Abonnement";
  if (path === "/coffre-fort" || path.endsWith("/coffre")) return "Coffre-fort";
  if (section === "jour-j") return "Jour J";
  if (section === "jour" || section === "deroulement") return "Déroulé";
  if (section === "devis") return "Devis & factures";
  if (section === "equipe") return "Équipe prestataires";
  if (section === "pratique") return "Lieux & accès";
  if (section) return appSectionTitle(section) ?? "Mariage";
  return null;
}
