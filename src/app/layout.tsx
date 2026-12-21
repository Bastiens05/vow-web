import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { AlertDock } from "@/components/alerts/alert-dock";
import { sessionAccess } from "@/server/access";
import { AssistantDock } from "@/components/assistant/assistant-dock";
import { preferredCoupleWedding } from "@/lib/domain/access";
import { weddingTitle } from "@/lib/domain/format";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { assistantEnabled } from "@/lib/domain/assistant";
import { DesktopNav, FreePlanBanner, MobileChrome } from "@/components/layout/app-nav";
import { PublicHeader } from "@/components/layout/public-header";
import { BillingGate } from "@/components/layout/billing-gate";
import { ChromeFrame } from "@/components/layout/chrome-frame";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { VaultButton, VaultLink } from "@/components/layout/vault-button";
import { VaultBoard } from "@/components/wedding/vault-board";
import { VAULT_CHECKLIST } from "@/lib/domain/vault";
import { createClient } from "@/lib/supabase/server";
import { latestUnreadAlert, listMyWeddings } from "@/server/data";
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
  return (
    <html lang="fr" className={`${inter.variable} ${display.variable} h-full antialiased`} data-vendor-space={vendorSpace ? "true" : undefined} data-theme={vendorSpace ? theme : undefined} style={{ colorScheme: vendorSpace ? theme : "light" }}>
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

async function defaultAssistantWedding(userId: string, role: "couple" | "vendor") {
  const weddings = await listMyWeddings(userId);
  if (role === "couple") return preferredCoupleWedding(weddings, userId)?.id ?? null;
  return weddings.find((wedding) => !wedding.is_demo)?.id ?? weddings[0]?.id ?? null;
}

async function AlertSlot() {
  const session = await getSession();
  if (!session) return null;
  const latest = await latestUnreadAlert(session.userId);
  const vault = await coupleVault(session.userId);
  const showCoupleVault = Boolean(vault && (session.profile.role === "couple" || vault.onCouplePage));
  const showVendorVault = session.profile.role === "vendor" && Boolean(session.vendor) && !showCoupleVault;
  const path = (await headers()).get("x-vow-path") ?? "";
  const opened = /^\/mariage\/([^/]+)/.exec(path)?.[1] ?? null;
  const vendorWeddings = session.profile.role === "vendor" ? await listMyWeddings(session.userId) : [];
  const leading =
    opened && session.profile.role === "vendor" ? (
      <WeddingSwitcher
        currentId={opened}
        weddings={vendorWeddings.map((wedding) => ({
          id: wedding.id,
          title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
          date: wedding.wedding_date,
          isDemo: wedding.is_demo,
        }))}
      />
    ) : null;
  const access = session.profile.role === "vendor" ? sessionAccess(session) : null;
  const trialDays = access?.reason === "trial" && access.daysLeft !== null && path !== "/abonnement" ? access.daysLeft : null;
  const freePlan = access?.reason === "gratuit";
  return (
    <AlertDock
      leading={leading}
      calm
      inApp={session.profile.notify_in_app}
      initialToast={session.profile.notify_in_app ? (latest?.body ?? null) : null}
      initialToastHref={session.profile.notify_in_app ? (latest?.href ?? null) : null}
      initialToastId={session.profile.notify_in_app ? (latest?.id ?? null) : null}
      initialToastSource={session.profile.notify_in_app ? (latest?.source ?? null) : null}
      initialUnread={latest ? 1 : 0}
      viewerRole={session.profile.role}
    >
      {trialDays !== null ? (
        <div className="mr-1 hidden max-w-xs md:block">
          <p className="text-[13px] leading-5 text-muted">
            Essai Pro : {trialDays} jour{trialDays > 1 ? "s" : ""} restant{trialDays > 1 ? "s" : ""}.{" "}
            <Link href="/tarifs" className="underline">
              Tarifs
            </Link>
          </p>
        </div>
      ) : null}
      {freePlan ? (
        <div className="mr-1 hidden max-w-xs md:block">
          <FreePlanBanner />
        </div>
      ) : null}
      {showCoupleVault && vault ? (
        <VaultButton href={`/mariage/${vault.weddingId}/coffre`} missing={vault.missing}>
          <VaultBoard weddingId={vault.weddingId} userId={session.userId} checklist={VAULT_CHECKLIST} stored={vault.stored} />
        </VaultButton>
      ) : null}
      {showVendorVault ? <VaultLink href="/coffre-fort" label="Coffre-fort" /> : null}
      {assistantEnabled() ? (
        <AssistantDock role={session.profile.role} defaultWeddingId={await defaultAssistantWedding(session.userId, session.profile.role)} />
      ) : null}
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

async function coupleVault(userId: string) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const match = /^\/mariage\/([^/]+)/.exec(path);
  const weddings = await listMyWeddings(userId);
  const onPath = match ? weddings.find((wedding) => wedding.id === match[1]) : null;
  const preview = Boolean(onPath && onPath.is_demo && onPath.couple_preview && onPath.created_by === userId);
  const onCouplePage = Boolean(onPath && (onPath.memberRole === "couple" || preview));
  const card = onCouplePage ? onPath : preferredCoupleWedding(weddings, userId);
  if (!card) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("vault_items").select("id, kind, label, file_name, storage_path").eq("wedding_id", card.id);
  const stored = data ?? [];
  const present = new Set(stored.map((item) => item.kind));
  const missing = VAULT_CHECKLIST.filter((item) => !present.has(item.kind)).length;
  return { weddingId: card.id, missing, stored, onCouplePage };
}
