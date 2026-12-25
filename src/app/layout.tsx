import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { AlertDock } from "@/components/alerts/alert-dock";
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
  const teslaSubpage = vendorSpace && Boolean(path) && !/^\/(?:mariage|dashboard\/weddings)\/[^/]+\/?$/.test(path);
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
  const weddings = await listMyWeddings(session.userId);
  const coupleHome = session.profile.role === "couple" ? preferredCoupleWedding(weddings, session.userId) : null;
  const opened = /^\/(?:mariage|dashboard\/weddings)\/([^/]+)/.exec(path)?.[1] ?? null;
  const vaultHref =
    session.profile.role === "couple"
      ? opened
        ? `/mariage/${opened}/coffre`
        : coupleHome
          ? `/mariage/${coupleHome.id}/coffre`
          : "/reglages"
      : "/coffre-fort";
  const copilotAllowed = session.profile.role === "vendor" && (session.featurePlan !== "essentiel" || session.isAdmin);
  return (
    <AlertDock
      vaultHref={vaultHref}
      copilotAllowed={copilotAllowed}
      vendorUserId={session.profile.role === "vendor" ? session.userId : null}
      menuRole={session.profile.role}
      menuName={session.vendor?.business_name || session.profile.full_name || "Compte"}
      menuEmail={session.email}
      weddingHref={coupleHome ? `/mariage/${coupleHome.id}` : "/dashboard?all=1"}
      weddings={weddings.map((wedding) => ({
        id: wedding.id,
        partnerOne: wedding.partner_one_name,
        partnerTwo: wedding.partner_two_name,
        date: wedding.wedding_date,
        isDemo: wedding.is_demo,
      }))}
      coupleHomeId={coupleHome?.id ?? null}
      fallbackName={session.vendor?.business_name || session.profile.full_name || "Ringlink"}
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

