"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SpaceBackButton } from "@/components/layout/space-back-button";
import { isPublicPath, needsSpaceBack } from "@/lib/domain/chrome";

export function ChromeFrame({
  publicHeader,
  mobile,
  desktop,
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
    path === "/bienvenue" ||
    path === "/mot-de-passe" ||
    path === "/mot-de-passe-oublie" ||
    path === "/cgu" ||
    path === "/confidentialite" ||
    path === "/mentions-legales";
  const authDesk = path === "/connexion" || path === "/inscription" || path === "/bienvenue" || path === "/mot-de-passe" || path === "/mot-de-passe-oublie";
  if (bareHome) {
    return (
      <main className="min-w-0">
        {needsSpaceBack(path) ? (
          <div className="rl-space-back-slot">
            <SpaceBackButton />
          </div>
        ) : null}
        {children}
      </main>
    );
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
      <div className="md:grid md:min-h-dvh md:grid-cols-[auto_minmax(0,1fr)]">
        {desktop}
        <div className="min-w-0">
          {alerts}
          <main className="vow-tab-clearance min-w-0 md:pb-10">
            {needsSpaceBack(path) ? (
              <div className="rl-space-back-slot rl-space-back-desktop">
                <SpaceBackButton />
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
