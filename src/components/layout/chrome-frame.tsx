"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPublicPath } from "@/lib/domain/chrome";

export function ChromeFrame({
  publicHeader,
  mobile,
  desktop: _desktop,
  alerts,
  coupleHome = false,
  role = null,
  children,
}: {
  publicHeader: ReactNode;
  mobile: ReactNode;
  desktop: ReactNode;
  alerts: ReactNode;
  coupleHome?: boolean;
  role?: "couple" | "vendor" | null;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const weddingHome = /^\/mariage\/[^/]+$/.test(path);
  const bareHome =
    coupleHome ||
    (role === "couple" && (path === "/espace" || weddingHome)) ||
    (role === "vendor" && (path === "/espace" || weddingHome));
  const pub = isPublicPath(path);
  const publicDesign =
    path === "/" ||
    path === "/connexion" ||
    path === "/inscription" ||
    path === "/inscription/bienvenue" ||
    path === "/bienvenue" ||
    path === "/mot-de-passe" ||
    path === "/mot-de-passe-oublie" ||
    path === "/cgu" ||
    path === "/confidentialite" ||
    path === "/sous-traitance" ||
    path === "/charte-testeurs" ||
    path === "/texte-couples-testeurs" ||
    path === "/mentions-legales" ||
    path === "/contact" ||
    path === "/devenir-testeur";
  const authDesk = path === "/connexion" || path === "/inscription" || path === "/inscription/bienvenue" || path === "/bienvenue" || path === "/mot-de-passe" || path === "/mot-de-passe-oublie";
  if (bareHome || role) {
    return <main className="vow-tab-clearance min-w-0">{children}</main>;
  }
  if (pub || !role) {
    return (
      <>
        {publicDesign || (!role && !pub) ? null : <div className={authDesk ? "lg:hidden" : undefined}>{publicHeader}</div>}
        <main className={authDesk || !role ? "min-w-0 lg:min-h-dvh" : "min-w-0"}>{children}</main>
      </>
    );
  }
  return (
    <>
      {mobile}
      <div className="min-w-0 md:min-h-dvh">
        {alerts}
        <main className="vow-tab-clearance min-w-0 md:pb-10">{children}</main>
      </div>
    </>
  );
}
