"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPublicPath } from "@/lib/domain/chrome";

export function ChromeFrame({
  publicHeader,
  mobile,
  desktop,
  alerts,
  children,
}: {
  publicHeader: ReactNode;
  mobile: ReactNode;
  desktop: ReactNode;
  alerts: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const pub = isPublicPath(path);
  const authDesk = path === "/connexion" || path === "/inscription" || path === "/bienvenue" || path === "/mot-de-passe" || path === "/mot-de-passe-oublie";
  if (pub) {
    return (
      <>
        <div className={authDesk ? "lg:hidden" : undefined}>{publicHeader}</div>
        <main className={authDesk ? "min-w-0 lg:min-h-dvh" : "min-w-0"}>{children}</main>
      </>
    );
  }
  return (
    <>
      {mobile}
      <div className="md:flex md:min-h-dvh">
        {desktop}
        <div className="min-w-0 md:flex-1">
          <div id="vow-notice" />
          {alerts}
          <main className="vow-tab-clearance min-w-0 md:pb-10">{children}</main>
        </div>
      </div>
    </>
  );
}
