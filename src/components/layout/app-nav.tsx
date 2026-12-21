import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { headers } from "next/headers";
import { AppBarLeading } from "@/components/layout/app-bar-leading";
import { BackControl } from "@/components/layout/back-control";
import { NavMenu } from "@/components/layout/nav-menu";
import { navigationItems } from "@/components/layout/navigation-items";
import { SpaceSwitcher } from "@/components/layout/space-switcher";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { preferredCoupleWedding } from "@/lib/domain/access";
import { sessionAccess } from "@/server/access";
import { backTarget, isPublicPath } from "@/lib/domain/chrome";
import { coupleHeroTitle } from "@/lib/domain/format";
import { countUnreadMessages, getWeddingSpace, listMyWeddings } from "@/server/data";
import { loadQuickReplies } from "@/server/actions/quick-replies";
import { isVendorCategory } from "@/lib/domain/categories";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { getSession, type SessionProfile } from "@/server/session";
export function TrialBanner({ days }: { days: number }) {
  return (
    <p className="mb-2 px-1 text-[13px] leading-5 text-muted">
      Essai Pro : {days} jour{days > 1 ? "s" : ""} restant{days > 1 ? "s" : ""}.{" "}
      <Link href="/tarifs" className="underline">
        Tarifs
      </Link>
    </p>
  );
}

export function FreePlanBanner() {
  return (
    <p className="mb-2 px-1 text-[13px] leading-5 text-muted">
      Votre essai est terminé, vous êtes sur l&apos;offre Gratuite.{" "}
      <Link href="/tarifs" className="underline">
        Tarifs
      </Link>
      {" · "}
      <a className="underline" href={CONTACT_MAILTO}>
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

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
      <Link href={session ? "/espace" : "/"} className="px-3" aria-label="Ringlink">
        <Logo />
      </Link>
      <SpaceSwitcher vendorHref={context.vendorHref} coupleHref={context.coupleHref} />
          {context.back ? (
        <div className="mt-6 px-3">
          <BackControl href={context.back.href} label={context.back.label} />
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
  const access = session?.profile.role === "vendor" ? sessionAccess(session) : null;
  const trialDays = access?.reason === "trial" && access.daysLeft !== null && path !== "/abonnement" ? access.daysLeft : null;
  const freePlan = access?.reason === "gratuit";
  const quickReplies =
    session?.profile.role === "vendor" && session.vendor
      ? await loadQuickReplies(session.vendor.id, isVendorCategory(session.vendor.category) ? session.vendor.category : null)
      : [];
  return (
    <>
      <header data-vow-appbar="" className={`${session ? "hidden" : ""} sticky top-0 z-[60] border-b border-line bg-ivory pt-[env(safe-area-inset-top)] px-3 text-ink md:hidden`}>
        <div className="flex h-10 items-center gap-2">
          <AppBarLeading
            signedIn={Boolean(session)}
            role={session?.profile.role ?? null}
            actingAsCouple={context.actingAsCouple}
          />
          <p className="ml-auto min-w-0 truncate text-right text-[11px] leading-none text-muted">{context.back || context.quiet ? "" : name}</p>
        </div>
        {trialDays !== null ? <TrialBanner days={trialDays} /> : null}
        {freePlan ? <FreePlanBanner /> : null}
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
    };
  }
  const match = /^\/mariage\/([^/]+)/.exec(path);
  const weddings = await listMyWeddings(session.userId);
  const coupleWedding = preferredCoupleWedding(weddings, session.userId);
  let actingAsCouple = false;
  if (match) {
    const space = await getWeddingSpace(match[1]);
    actingAsCouple = space.actingAsCouple;
  }
  const coupleId = session.profile.role === "couple" ? (coupleWedding?.id ?? null) : actingAsCouple && match ? match[1] : null;
  const opened = match ? weddings.find((wedding) => wedding.id === match[1]) : null;
  const inWedding = Boolean(match) && session.profile.role === "vendor" && !actingAsCouple;
  const focus = coupleWedding ?? opened;
  const primaryWeddingId = session.profile.role === "couple" ? (coupleWedding?.id ?? null) : null;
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
  };
}
