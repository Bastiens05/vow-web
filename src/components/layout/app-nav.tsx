import Link from "next/link";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { headers } from "next/headers";
import { BackControl } from "@/components/layout/back-control";
import { CoupleSidebar } from "@/components/layout/couple-sidebar";
import { NavMenu } from "@/components/layout/nav-menu";
import { navigationItems } from "@/components/layout/navigation-items";
import { SpaceSwitcher } from "@/components/layout/space-switcher";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { coupleWeddingChoices, resolveCoupleWedding } from "@/server/couple-wedding";
import { partitionWeddings } from "@/lib/domain/access";
import { CoupleWeddingSwitcher } from "@/components/wedding/couple-wedding-switcher";
import { backTarget, isPublicPath } from "@/lib/domain/chrome";
import { coupleHeroTitle, todayIso } from "@/lib/domain/format";
import { daysUntil, heroCountdown } from "@/lib/domain/next-actions";
import { countUnreadMessages, getWeddingSpace, listMyWeddings } from "@/server/data";
import { getSession, type SessionProfile } from "@/server/session";
import { publicObjectUrl } from "@/lib/storage";

export async function DesktopNav() {
  const session = await getSession();
  const context = await navContext(session);
  const unread = session ? (await countUnreadMessages(session.userId)) > 0 : false;
  const couple = session?.profile.role === "couple" || context.actingAsCouple;
  if (session && (couple || session.profile.role === "vendor")) {
    const countdown = context.weddingDate ? heroCountdown(daysUntil(context.weddingDate, todayIso())) : null;
    const figure = countdown && countdown.figure !== "—" ? countdown.figure : null;
    const inWedding = context.vendorInWedding && !couple;
    const studio = session.vendor?.business_name?.trim() || "";
    const logo = session.vendor?.logo_path ? publicObjectUrl("vendor-media", session.vendor.logo_path) : null;
    return (
      <CoupleSidebar
        items={couple ? context.coupleItems : context.sideItems}
        weddingName={couple ? context.weddingName : "Votre espace"}
        countdown={couple ? figure : null}
        userName={studio || session.profile.full_name || "Vous"}
        navLabel={couple ? "Espace mariés" : "Espace prestataire"}
        identityHref={couple ? undefined : "/espace"}
        identityLogo={couple ? null : logo}
        identityMark={couple ? undefined : studio || "Votre espace"}
        unread={unread}
        live={
          !couple && session.profile.role === "vendor"
            ? {
                role: "vendor",
                category: session.vendor?.category ?? null,
                primaryWeddingId: null,
                actingAsCouple: context.actingAsCouple,
                isAdmin: Boolean(session.isAdmin),
                weddingNames: context.weddingNames,
              }
            : null
        }
        section={
          inWedding
            ? {
                title: context.openedWeddingName || "Ce mariage",
                backHref: "/mariages",
                backLabel: "Retour à tous les mariages",
              }
            : null
        }
        groups={
          couple
            ? undefined
            : [
                {
                  caption: inWedding ? "" : "Espace",
                  labels: context.sideItems
                    .map((item) => item.label)
                    .filter((label) => !["Accueil", "Réglages", "Admin", "Aperçu"].includes(label)),
                },
              ]
        }
        extra={
          <>
            <SpaceSwitcher vendorHref={context.vendorHref} coupleHref={context.coupleHref} />
            {couple && context.primaryWeddingId ? (
              <CoupleWeddingSwitcher weddingId={context.primaryWeddingId} weddings={context.coupleWeddings} />
            ) : null}
          </>
        }
        account={
          couple
            ? undefined
            : [
                { href: "/reglages", label: "Réglages", icon: "gear" },
                ...(session.isAdmin ? [{ href: "/admin", label: "Admin", icon: "gear" as const }] : []),
              ]
        }
      />
    );
  }
  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] flex-col border-r border-line bg-ivory px-3 py-6 md:flex">
      <Link href={session ? "/espace" : "/"} className="px-3" aria-label="RINGLINK">
        <RinglinkWordmark />
      </Link>
      <SpaceSwitcher vendorHref={context.vendorHref} coupleHref={context.coupleHref} />
      {context.back ? (
        <div className="mt-6 px-3">
          <BackControl fallback={context.back.href} label={context.back.label} />
        </div>
      ) : null}
      <NavMenu
        role={session?.profile.role ?? null}
        category={session?.vendor?.category ?? null}
        signedIn={Boolean(session)}
        variant="side"
        primaryWeddingId={context.primaryWeddingId}
        actingAsCouple={context.actingAsCouple}
        isAdmin={Boolean(session?.isAdmin)}
        messageUnread={unread}
      />
      {session ? <SignOutButton /> : null}
    </aside>
  );
}

export async function MobileChrome() {
  const session = await getSession();
  const context = await navContext(session);
  const unread = session ? (await countUnreadMessages(session.userId)) > 0 : false;
  return (
    <>
      {session?.profile.role === "couple" && context.primaryWeddingId ? (
        <div className="px-3 pt-2 md:hidden">
          <CoupleWeddingSwitcher weddingId={context.primaryWeddingId} weddings={context.coupleWeddings} />
        </div>
      ) : null}
      {context.quiet ? null : (
      <NavMenu
        role={session?.profile.role ?? null}
        category={session?.vendor?.category ?? null}
        signedIn={Boolean(session)}
        variant="tab"
        primaryWeddingId={context.primaryWeddingId}
        actingAsCouple={context.actingAsCouple}
        isAdmin={Boolean(session?.isAdmin)}
        messageUnread={unread}
      />
      )}
    </>
  );
}

export function PublicHeader({ accounts = true, overlay = false }: { accounts?: boolean; overlay?: boolean }) {
  return (
    <header
      className={`z-30 flex h-16 items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5 ${
        overlay
          ? "fixed inset-x-0 top-0 border-0 bg-transparent text-[var(--land-ink)]"
          : "sticky top-0 border-b border-line bg-[var(--vow-glass)] backdrop-blur-md"
      }`}
    >
      <Link href="/" aria-label="RINGLINK">
        <RinglinkWordmark />
      </Link>
      <nav className="flex items-center gap-1 text-base sm:gap-3">
        {accounts ? (
          <>
            <Link
              href="/connexion"
              className={`inline-flex min-h-12 items-center px-2 font-medium sm:px-3 ${overlay ? "text-[var(--land-ink)]" : "text-ink"}`}
            >
              Connexion
            </Link>
            <Link
              href="/inscription"
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium sm:min-h-12 sm:px-4 sm:text-base ${overlay ? "bg-[var(--land-ink)] text-[var(--land-bg)]" : "border border-[var(--vow-sage)] bg-paper text-ink"}`}
            >
              <span className="sm:hidden">Compte</span>
              <span className="hidden sm:inline">Créer un compte</span>
            </Link>
          </>
        ) : null}
      </nav>
    </header>
  );
}

async function navContext(session: SessionProfile | null) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const quiet = isPublicPath(path);
  if (!session) {
    return {
      path,
      primaryWeddingId: null,
      actingAsCouple: false,
      quiet,
      vendorHref: null,
      coupleHref: null,
      back: null,
      coupleItems: [],
      sideItems: [],
      vendorInWedding: false,
      weddingName: "Votre mariage",
      openedWeddingName: null as string | null,
      weddingNames: {} as Record<string, string>,
      weddingDate: null as string | null,
      coupleWeddings: [] as { id: string; title: string; date: string | null }[],
    };
  }
  const match = /^\/mariage\/([^/]+)/.exec(path);
  const weddings = await listMyWeddings(session.userId);
  const dated = weddings.map((wedding) => ({
    ...wedding,
    weddingDate: wedding.wedding_date,
    isDemo: wedding.is_demo,
  }));
  const { upcoming, past } = partitionWeddings(dated, todayIso());
  const primary = upcoming.find((wedding) => !wedding.isDemo) ?? upcoming[0] ?? past[0] ?? null;
  const rememberedCouple = await resolveCoupleWedding(weddings, session.userId);
  const openedCouple =
    match && session.profile.role === "couple"
      ? (weddings.find((wedding) => wedding.id === match[1] && wedding.memberRole === "couple") ?? null)
      : null;
  const coupleWedding = openedCouple ?? rememberedCouple;
  let actingAsCouple = false;
  if (match) {
    const space = await getWeddingSpace(match[1]);
    actingAsCouple = space.actingAsCouple;
  }
  const coupleId = session.profile.role === "couple" ? (coupleWedding?.id ?? null) : actingAsCouple && match ? match[1] : null;
  const opened = match ? weddings.find((wedding) => wedding.id === match[1]) : null;
  const inWedding = Boolean(match) && session.profile.role === "vendor" && !actingAsCouple;
  const named = coupleWedding ?? opened;
    const focus = session.profile.role === "vendor" ? (primary ?? named) : named;
  const primaryWeddingId = session.profile.role === "couple" ? (coupleWedding?.id ?? null) : (primary?.id ?? null);
  return {
    path,
    primaryWeddingId,
    actingAsCouple,
    quiet,
    vendorHref: session.profile.role === "vendor" ? "/espace" : null,
    coupleHref: coupleWedding ? `/mariage/${coupleWedding.id}` : null,
    back: backTarget(path, session.profile.role, actingAsCouple),
    coupleItems: navigationItems(
      path,
      session.profile.role,
      session.vendor?.category ?? null,
      true,
      coupleId ?? coupleWedding?.id ?? null,
      actingAsCouple || session.profile.role === "couple",
      Boolean(session.isAdmin),
    ),
    sideItems: navigationItems(
      path,
      session.profile.role,
      session.vendor?.category ?? null,
      true,
      primaryWeddingId,
      actingAsCouple,
      Boolean(session.isAdmin),
    ),
    vendorInWedding: inWedding,
    weddingName: focus ? coupleHeroTitle(focus.partner_one_name, focus.partner_two_name) : "Votre espace",
    openedWeddingName: opened ? coupleHeroTitle(opened.partner_one_name, opened.partner_two_name) : null,
    weddingNames: Object.fromEntries(weddings.map((wedding) => [wedding.id, coupleHeroTitle(wedding.partner_one_name, wedding.partner_two_name)])),
    weddingDate: focus?.wedding_date ?? null,
    coupleWeddings: coupleWeddingChoices(weddings),
  };
}
