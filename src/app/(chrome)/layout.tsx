import { Suspense } from "react";
import { headers } from "next/headers";
import { HelpContactLink } from "@/components/layout/help-contact-link";
import { LegalFoot } from "@/components/layout/legal-foot";
import { isPublicPath } from "@/lib/domain/chrome";
import { AlertDock } from "@/components/alerts/alert-dock";
import { NotifySlot } from "@/components/alerts/notify-slot";
import { resolveCoupleWedding } from "@/server/couple-wedding";
import { DesktopNav, MobileChrome, PublicHeader } from "@/components/layout/app-nav";
import { BillingGate } from "@/components/layout/billing-gate";
import { ChromeFrame } from "@/components/layout/chrome-frame";
import { AppHeader } from "@/components/layout/app-header";
import { CoupleWeddingSwitchBar } from "@/components/wedding/couple-wedding-switch-bar";
import { BackNavProvider } from "@/components/layout/back-nav";
import { UnsavedChangesProvider } from "@/components/layout/unsaved-changes";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { VaultButton, VaultLink } from "@/components/layout/vault-button";
import { DossierSheetClose } from "@/components/alerts/dossier-sheet-close";
import { VendorAvatar } from "@/components/vendor/vendor-avatar";
import { vendorAvatarName } from "@/lib/domain/vendor-avatar";
import { VaultBoard } from "@/components/wedding/vault-board";
import { VAULT_CHECKLIST } from "@/lib/domain/vault";
import { createClient } from "@/lib/supabase/server";
import { countUnreadAlerts, latestUnreadAlert, listMyWeddings } from "@/server/data";
import { getSession } from "@/server/session";
import { TesterFeedback } from "@/components/feedback/tester-feedback";

export default async function ChromeLayout({ children }: { children: React.ReactNode }) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const session = await getSession();
  const coupleHome =
    (path === "/espace" || /^\/mariage\/[^/]+$/.test(path)) && session?.profile.role === "couple";
  const vendorHome = path === "/espace" && session?.profile.role === "vendor";
  const vendorWeddingHome = /^\/mariage\/[^/]+$/.test(path) && session?.profile.role === "vendor";
  const bareHome = coupleHome || vendorHome || vendorWeddingHome;
  const mockupChrome = Boolean(session) && path !== "/" && !path.startsWith("/admin");
  const showAppHeader = Boolean(session) && !mockupChrome;
  return (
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
          {session && mockupChrome && !isPublicPath(path) ? (
            <NotifySlot role={session.profile.role === "vendor" || session.profile.role === "couple" ? session.profile.role : null}>
              <Suspense fallback={null}>
                <AlertSlot />
              </Suspense>
            </NotifySlot>
          ) : null}
          {session && !isPublicPath(path) && !(session.profile.role === "vendor" && (path === "/espace" || path.startsWith("/mariage/"))) ? (
            <footer className="help-foot">
              <HelpContactLink />
            </footer>
          ) : null}
          {path === "/" || path === "/inscription" || path === "/inscription/bienvenue" ? null : <LegalFoot />}
          {session && (session.isAdmin || Boolean(session.profile && "beta_tester" in session.profile && session.profile.beta_tester)) ? (
            <TesterFeedback />
          ) : null}
        </BillingGate>
      </BackNavProvider>
    </UnsavedChangesProvider>
  );
}

function MobileBarFallback() {
  return <div className="h-14 border-b border-line bg-ivory md:hidden" aria-hidden />;
}

async function AlertSlot() {
  const session = await getSession();
  if (!session) return null;
  const latest = await latestUnreadAlert(session.userId);
  const unread = await countUnreadAlerts(session.userId);
  const vault = await coupleVault(session.userId);
  const showCoupleVault = Boolean(vault && (session.profile.role === "couple" || vault.onCouplePage));
  const showVendorVault = session.profile.role === "vendor" && Boolean(session.vendor) && !showCoupleVault;
  return (
    <div className="rl-app-header-alerts">
      <div className="flex items-center justify-end gap-0.5">
        {session.profile.role === "vendor" && session.vendor ? (
          <VendorAvatar
            className="rl-header-avatar"
            logoPath={session.vendor.logo_path}
            name={vendorAvatarName(session.vendor.business_name, session.profile.full_name)}
          />
        ) : null}
        {showCoupleVault && vault ? (
          <VaultButton href={`/mariage/${vault.weddingId}/coffre`} missing={vault.missing}>
            <VaultBoard weddingId={vault.weddingId} userId={session.userId} checklist={VAULT_CHECKLIST} stored={vault.stored} />
          </VaultButton>
        ) : null}
        {showVendorVault ? <VaultLink href="/coffre-fort" label="Coffre-fort" /> : null}
        <Suspense fallback={null}>
          <DossierSheetClose />
        </Suspense>
        <RealtimeRefresh
          channel="message-badges"
          subscriptions={[
            { table: "message_reads", event: "INSERT" },
            { table: "notification_reads", event: "INSERT" },
          ]}
        />
        <AlertDock
          calm
          inApp={session.profile.notify_in_app}
          initialToast={session.profile.notify_in_app ? (latest?.body ?? null) : null}
          initialToastHref={session.profile.notify_in_app ? (latest?.href ?? null) : null}
          initialUnread={unread}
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
