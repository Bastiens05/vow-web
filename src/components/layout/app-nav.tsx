import Link from "next/link";
import { Logo, LogoMark } from "@/components/brand/logo";
import { headers } from "next/headers";
import { BackControl } from "@/components/layout/back-control";
import { NavMenu } from "@/components/layout/nav-menu";
import { navigationItems } from "@/components/layout/navigation-items";
import { SpaceSwitcher } from "@/components/layout/space-switcher";
import { WeddingSwitcher } from "@/components/wedding/wedding-switcher";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { partitionWeddings, preferredCoupleWedding } from "@/lib/domain/access";
import { vendorAccess } from "@/lib/domain/billing";
import { backTarget, isPublicPath } from "@/lib/domain/chrome";
import { coupleHeroTitle, todayIso, weddingTitle } from "@/lib/domain/format";
import { countUnreadMessages, getWeddingSpace, listMyWeddings } from "@/server/data";
import { loadQuickReplies } from "@/server/actions/quick-replies";
import { isVendorCategory } from "@/lib/domain/categories";
import { getSession, type SessionProfile } from "@/server/session";
export async function DesktopNav() {
  const session = await getSession();
  const context = await navContext(session);
  const couple = session?.profile.role === "couple" || context.actingAsCouple;
  if (session && (couple || session.profile.role === "vendor")) {
    return null;
  }
  const unread = session ? (await countUnreadMessages(session.userId)) > 0 : false;
  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col border-r border-line bg-ivory px-3 py-6 md:flex">
      <Link href={session ? "/espace" : "/"} className="px-3" aria-label="VOW">
        <Logo />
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
  const name = session?.vendor?.business_name || session?.profile.full_name || "";
  const unread = session ? (await countUnreadMessages(session.userId)) > 0 : false;
  const path = (await headers()).get("x-vow-path") ?? "";
  const access = session?.profile.role === "vendor"
    ? vendorAccess({
        role: "vendor",
        isAdmin: Boolean(session.isAdmin),
        status: session.billing?.status ?? null,
        trialEndsAt: session.billing?.trial_ends_at ?? null,
        testerUntil: session.billing?.tester_until ?? null,
      })
    : null;
  const trialDays = access?.reason === "trial" && access.daysLeft !== null && path !== "/abonnement" ? access.daysLeft : null;
  const quickReplies =
    session?.profile.role === "vendor" && session.vendor
      ? await loadQuickReplies(session.vendor.id, isVendorCategory(session.vendor.category) ? session.vendor.category : null)
      : [];
  return (
    <>
      <header data-vow-appbar="" className="sticky top-0 z-[60] border-b border-line bg-[#f7f3ec] px-3 pr-28 md:hidden">
        <div className="flex h-12 items-center gap-2">
          {context.switcher ? (
            <Link href="/espace" className="shrink-0" aria-label="VOW">
              <LogoMark className="h-8 w-8" />
            </Link>
          ) : context.back ? (
            <BackControl fallback={context.back.href} label={context.back.label} />
          ) : (
            <Link href={session ? "/espace" : "/"} className="shrink-0" aria-label="VOW">
              <Logo />
            </Link>
          )}
          {context.switcher ? <WeddingSwitcher currentId={context.switcher.currentId} weddings={context.switcher.weddings} embedded /> : null}
          {trialDays !== null ? (
            <Link href="/abonnement" className="ml-auto shrink-0 rounded-full border border-line bg-accent-soft px-2 py-1 text-[11px] leading-none text-ink no-underline">
              Essai · {trialDays} j
            </Link>
          ) : (
            <p className="ml-auto min-w-0 truncate text-right text-[11px] leading-none text-muted">{context.back || context.quiet ? "" : name}</p>
          )}
        </div>
      </header>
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
        quickReplies={quickReplies}
      />
      )}
    </>
  );
}

async function navContext(session: SessionProfile | null) {
  const path = (await headers()).get("x-vow-path") ?? "";
  const quiet = isPublicPath(path);
  if (!session) {
    return {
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
      switcher: null as { currentId: string; weddings: { id: string; title: string; date: string; isDemo: boolean }[] } | null,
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
  const coupleWedding = preferredCoupleWedding(dated, session.userId);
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
  const weddingHome = Boolean(match) && (path === `/mariage/${match?.[1]}` || path.startsWith(`/mariage/${match?.[1]}?`));
  const switcher =
    session.profile.role === "vendor" && !actingAsCouple && weddingHome && match
      ? {
          currentId: match[1],
          weddings: weddings.map((wedding) => ({
            id: wedding.id,
            title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
            date: wedding.wedding_date,
            isDemo: wedding.is_demo,
          })),
        }
      : null;
  return {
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
    switcher,
  };
}
