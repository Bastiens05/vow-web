import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Instrument_Serif, Inter, Jost, Playfair_Display } from "next/font/google";
import { Suspense } from "react";
import { headers } from "next/headers";
import { CookieConsent, CookieManageButton } from "@/components/consent/cookie-consent";
import { HelpContactLink } from "@/components/layout/help-contact-link";
import { LegalFoot } from "@/components/layout/legal-foot";
import { isPublicPath } from "@/lib/domain/chrome";
import { gaMeasurementId } from "@/lib/analytics";
import { AlertDock } from "@/components/alerts/alert-dock";
import { FrenchValidity } from "@/components/forms/french-validity";
import { resolveCoupleWedding } from "@/server/couple-wedding";
import { DesktopNav, MobileChrome, PublicHeader } from "@/components/layout/app-nav";
import { BillingGate } from "@/components/layout/billing-gate";
import { ChromeFrame } from "@/components/layout/chrome-frame";
import { AppHeader } from "@/components/layout/app-header";
import { CoupleWeddingSwitchBar } from "@/components/wedding/couple-wedding-switch-bar";
import { BackNavProvider } from "@/components/layout/back-nav";
import { RinglinkAppClass } from "@/components/layout/ringlink-app-class";
import { UnsavedChangesProvider } from "@/components/layout/unsaved-changes";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { VaultButton, VaultLink } from "@/components/layout/vault-button";
import { VaultBoard } from "@/components/wedding/vault-board";
import { VAULT_CHECKLIST } from "@/lib/domain/vault";
import { createClient } from "@/lib/supabase/server";
import { latestUnreadAlert, listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";
import "./globals.css";
import "@/styles/mockups.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument" });
const jost = Jost({ subsets: ["latin"], weight: ["200", "300", "400", "500"], variable: "--font-jost" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-cormorant" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-playfair" });

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
};

export const metadata: Metadata = {
  title: { default: "RINGLINK", template: "%s · RINGLINK" },
  description: "L'application du mariage de demain.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "RINGLINK",
    description: "L'application du mariage de demain.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  const coupleHome =
    (path === "/espace" || /^\/mariage\/[^/]+$/.test(path)) && session?.profile.role === "couple";
  const vendorHome = path === "/espace" && session?.profile.role === "vendor";
  const vendorWeddingHome = /^\/mariage\/[^/]+$/.test(path) && session?.profile.role === "vendor";
  const bareHome = coupleHome || vendorHome || vendorWeddingHome;
  const mockupChrome = Boolean(session) && path !== "/" && !path.startsWith("/admin");
  const showAppHeader = Boolean(session) && !mockupChrome;
  const ringlinkApp = path !== "/";
  const measurementId = gaMeasurementId();
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={`${inter.variable} ${instrument.variable} ${jost.variable} ${cormorant.variable} ${playfair.variable} h-full antialiased${ringlinkApp ? " rl-app" : ""}`}>
      <body className={`min-h-dvh bg-ivory text-ink${ringlinkApp ? " rl-app" : ""}`}>
        {measurementId ? (
          <script
            dangerouslySetInnerHTML={{
              __html:
                "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});",
            }}
          />
        ) : null}
        <FrenchValidity />
        <RinglinkAppClass />
        <UnsavedChangesProvider>
          <BackNavProvider role={session?.profile.role ?? null}>
          <BillingGate>
            {showAppHeader ? (
              <Suspense fallback={<div className="rl-app-header" aria-hidden />}>
                <AppHeader
                  alerts={
                    bareHome ? null : (
                      <Suspense fallback={null}>
                        <AlertSlot />
                      </Suspense>
                    )
                  }
                />
              </Suspense>
            ) : null}
            {session?.profile.role === "couple" ? (
              <Suspense fallback={null}>
                <CoupleWeddingSwitchBar />
              </Suspense>
            ) : null}
            <ChromeFrame
              coupleHome={bareHome}
              role={session?.profile.role ?? null}
              publicHeader={
                path.startsWith("/galerie/") ? null : (
                  <PublicHeader accounts={!path.startsWith("/invitation/")} overlay={path === "/"} />
                )
              }
              mobile={
                <Suspense fallback={<MobileBarFallback />}>
                  <MobileChrome />
                </Suspense>
              }
              desktop={
                <Suspense fallback={<div className="hidden border-r border-line md:block" />}>
                  <DesktopNav />
                </Suspense>
              }
              alerts={null}
            >
              {children}
            </ChromeFrame>
            {session && !isPublicPath(path) ? (
              <footer className="help-foot">
                <HelpContactLink />
              </footer>
            ) : null}
            <LegalFoot />
            {measurementId ? (
              <>
                <CookieConsent measurementId={measurementId} />
                <footer className="cookie-foot">
                  <CookieManageButton />
                </footer>
              </>
            ) : null}
          </BillingGate>
          </BackNavProvider>
        </UnsavedChangesProvider>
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
  const vault = await coupleVault(session.userId);
  const showCoupleVault = Boolean(vault && (session.profile.role === "couple" || vault.onCouplePage));
  const showVendorVault = session.profile.role === "vendor" && Boolean(session.vendor) && !showCoupleVault;
  return (
    <div className="rl-app-header-alerts">
      <div className="flex items-center justify-end gap-0.5">
        {showCoupleVault && vault ? (
          <VaultButton href={`/mariage/${vault.weddingId}/coffre`} missing={vault.missing}>
            <VaultBoard weddingId={vault.weddingId} userId={session.userId} checklist={VAULT_CHECKLIST} stored={vault.stored} />
          </VaultButton>
        ) : null}
        {showVendorVault ? <VaultLink href="/coffre-fort" label="Coffre-fort" /> : null}
        <RealtimeRefresh
          channel="message-badges"
          subscriptions={[
            { table: "messages", event: "INSERT" },
            { table: "message_reads", event: "INSERT" },
            { table: "notification_reads", event: "INSERT" },
          ]}
        />
        <AlertDock
          calm
          inApp={session.profile.notify_in_app}
          initialToast={session.profile.notify_in_app ? (latest?.body ?? null) : null}
          initialToastHref={session.profile.notify_in_app ? (latest?.href ?? null) : null}
          initialUnread={latest ? 1 : 0}
        />
      </div>
    </div>
  );
}

async function coupleVault(userId: string) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const match = /^\/mariage\/([^/]+)/.exec(path);
  const weddings = await listMyWeddings(userId);
  const onPath = match ? weddings.find((wedding) => wedding.id === match[1]) : null;
  const preview = Boolean(onPath && onPath.is_demo && onPath.couple_preview && onPath.created_by === userId);
  const onCouplePage = Boolean(onPath && (onPath.memberRole === "couple" || preview));
  const card = onCouplePage ? onPath : await resolveCoupleWedding(weddings, userId);
  if (!card) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("vault_items").select("id, kind, label, file_name, storage_path").eq("wedding_id", card.id);
  const stored = data ?? [];
  const present = new Set(stored.map((item) => item.kind));
  const missing = VAULT_CHECKLIST.filter((item) => !present.has(item.kind)).length;
  return { weddingId: card.id, missing, stored, onCouplePage };
}
