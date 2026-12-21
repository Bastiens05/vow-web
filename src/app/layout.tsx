import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { backTarget } from "@/lib/domain/chrome";
import { AlertDock } from "@/components/alerts/alert-dock";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { appSectionTitle } from "@/lib/domain/home-apps";
import { DesktopNav, MobileChrome } from "@/components/layout/app-nav";
import { PublicHeader } from "@/components/layout/public-header";
import { BillingGate } from "@/components/layout/billing-gate";
import { ChromeFrame } from "@/components/layout/chrome-frame";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { latestUnreadAlert, listMyWeddings } from "@/server/data";
import { preferredCoupleWedding } from "@/lib/domain/access";
import { getSession } from "@/server/session";
import { publicMetadataBase } from "@/lib/domain/ringlink-origin";
import { ringlinkNightSpace } from "@/lib/domain/night-space";
import { THEME_COOKIE, parseRinglinkTheme } from "@/lib/domain/theme";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";
import "./vendor-night.css";

const metadataBase = publicMetadataBase();

const inter = Inter({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-inter" });
const display = Space_Grotesk({ subsets: ["latin"], weight: ["400"], variable: "--font-space" });

export const viewport: Viewport = {
  themeColor: "#F4F5F7",
  colorScheme: "light",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: metadataBase ? new URL(metadataBase) : undefined,
  title: { default: "Ringlink", template: "%s · Ringlink" },
  description: "Messages, devis, documents et planning du Jour J, au même endroit.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Ringlink", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
  openGraph: {
    title: "Les mariés et leurs prestataires, enfin connectés.",
    description: "Messages, devis, documents et planning du Jour J, au même endroit.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    title: "Les mariés et leurs prestataires, enfin connectés.",
    description: "Messages, devis, documents et planning du Jour J, au même endroit.",
    images: ["/og.png"],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const landingOnly = process.env.LANDING_ONLY === "1";
  const session = landingOnly ? null : await getSession();
  const path = (await headers()).get("x-vow-path") ?? "";
  const vendorSpace = ringlinkNightSpace({ signedIn: Boolean(session), path });
  const theme = vendorSpace ? parseRinglinkTheme((await cookies()).get(THEME_COOKIE)?.value) : "light";
  const teslaSubpage = vendorSpace && Boolean(path) && !/^\/mariage\/[^/]+\/?$/.test(path);
  return (
    <html lang="fr" className={`${inter.variable} ${display.variable} h-full antialiased`} data-vendor-space={vendorSpace ? "true" : undefined} data-theme={vendorSpace ? theme : undefined} data-tesla-subpage={teslaSubpage ? "true" : undefined} style={{ colorScheme: vendorSpace ? theme : "light" }}>
      <body className="min-h-dvh bg-ivory text-ink">
        <ThemeProvider enabled={vendorSpace} initialTheme={vendorSpace ? theme : "dark"}>
        <ChromeFrame
          landingOnly={landingOnly}
          publicHeader={landingOnly ? null : <PublicHeader />}
          mobile={
            landingOnly ? null : (
              <Suspense fallback={<MobileBarFallback />}>
                <MobileChrome />
              </Suspense>
            )
          }
          desktop={
            landingOnly ? null : (
              <Suspense fallback={<div className="hidden border-r border-line md:block" />}>
                <DesktopNav />
              </Suspense>
            )
          }
          alerts={
            landingOnly ? null : (
              <Suspense fallback={null}>
                <AlertSlot />
              </Suspense>
            )
          }
        >
          {landingOnly ? children : <BillingGate>{children}</BillingGate>}
        </ChromeFrame>
        </ThemeProvider>
      </body>
    </html>
  );
}

function MobileBarFallback() {
  return <div className="h-14 border-b border-line bg-ivory md:hidden" aria-hidden />;
}

async function AlertSlot() {
  const session = await getSession();
  if (!session) return null;
  const latest = await latestUnreadAlert(session.userId);
  const path = (await headers()).get("x-vow-path") ?? "";
  const opened = /^\/mariage\/([^/]+)/.exec(path)?.[1] ?? null;
  const vendorWeddings = session.profile.role === "vendor" ? await listMyWeddings(session.userId) : [];
  const coupleWeddings = session.profile.role === "couple" ? await listMyWeddings(session.userId) : [];
  const openedWedding = opened ? (session.profile.role === "vendor" ? vendorWeddings : coupleWeddings).find((wedding) => wedding.id === opened) : null;
  const weddingRoot = Boolean(opened && (path === `/mariage/${opened}` || path === `/mariage/${opened}/`));
  const back = backTarget(path, session.profile.role, session.profile.role === "couple");
  const appBack = ["/messages", "/reglages", "/abonnement", "/coffre-fort", "/compte"].includes(path);
  const coupleHome = preferredCoupleWedding(coupleWeddings, session.userId);
  const appBackHref = session.profile.role === "couple" && coupleHome ? `/mariage/${coupleHome.id}` : "/espace";
  const section = opened ? path.slice(`/mariage/${opened}/`.length).split("/")[0] ?? "" : "";
  const pageTitle =
    path === "/dashboard" || path === "/mariages" || path === "/espace"
      ? "Tous les mariages"
      : path === "/messages"
        ? "Messages"
        : path === "/reglages"
          ? "Réglages"
          : path === "/abonnement"
            ? "Abonnement"
            : path === "/coffre-fort" || path.endsWith("/coffre")
              ? "Coffre-fort"
              : opened && !weddingRoot
                ? appSectionTitle(section) ?? "Mariage"
                : null;
  const leading = openedWedding && !weddingRoot ? (
    <Link href={back?.href ?? `/mariage/${openedWedding.id}`} className="inline-flex min-h-10 items-center text-2xl leading-none text-ink" aria-label="Retour">
      ‹
    </Link>
  ) : openedWedding ? (
    <div className="min-w-0">
      {session.profile.role === "vendor" ? (
        <WeddingSwitcher
          currentId={openedWedding.id}
          weddings={vendorWeddings.map((wedding) => ({
            id: wedding.id,
            title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
            date: wedding.wedding_date,
            isDemo: wedding.is_demo,
          }))}
        />
      ) : (
        <p className="truncate text-base font-medium tracking-[-0.01em] text-ink">{weddingTitle(openedWedding.partner_one_name, openedWedding.partner_two_name)}</p>
      )}
      <p className="truncate text-[12px] font-normal text-muted">{formatLongDate(openedWedding.wedding_date)}</p>
    </div>
  ) : back || appBack ? (
    <Link href={back?.href ?? appBackHref} className="inline-flex min-h-10 items-center text-2xl leading-none text-ink" aria-label="Retour">
      ‹
    </Link>
  ) : (
    <p className="truncate text-base font-medium tracking-[-0.01em] text-ink">{session.vendor?.business_name || session.profile.full_name || "Ringlink"}</p>
  );
  const vaultHref = session.profile.role === "couple" && opened ? `/mariage/${opened}/coffre` : "/coffre-fort";
  const center = pageTitle ? (
    <div className="max-w-[12rem]">
      <p className="truncate text-[17px] font-medium tracking-[-0.01em] text-ink">{pageTitle === "Devis" ? "Devis & factures" : pageTitle === "Prestataires" ? "Équipe prestataires" : pageTitle === "Pratique" ? "Lieux & accès" : pageTitle}</p>
      {openedWedding ? <p className="truncate text-[12px] text-muted">{weddingTitle(openedWedding.partner_one_name, openedWedding.partner_two_name)}</p> : null}
    </div>
  ) : null;
  return (
    <AlertDock
      leading={leading}
      center={center}
      vaultHref={vaultHref}
      menuRole={session.profile.role}
      menuName={session.vendor?.business_name || session.profile.full_name || "Compte"}
      menuEmail={session.email}
      weddingHref={coupleHome ? `/mariage/${coupleHome.id}` : "/espace"}
      calm
      inApp={session.profile.notify_in_app}
      initialToast={session.profile.notify_in_app ? (latest?.body ?? null) : null}
      initialToastHref={session.profile.notify_in_app ? (latest?.href ?? null) : null}
      initialToastId={session.profile.notify_in_app ? (latest?.id ?? null) : null}
      initialToastSource={session.profile.notify_in_app ? (latest?.source ?? null) : null}
      initialUnread={latest ? 1 : 0}
      viewerRole={session.profile.role}
    >
      {null}
      <RealtimeRefresh
        channel="message-badges"
        subscriptions={[
          { table: "messages", event: "INSERT" },
          { table: "message_reads", event: "INSERT" },
          { table: "notification_reads", event: "INSERT" },
        ]}
      />
    </AlertDock>
  );
}

