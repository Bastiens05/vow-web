"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { InviteDecisionCard } from "@/components/alerts/invite-decision-card";
import { createClient } from "@/lib/supabase/client";
import { presentStoredBrand } from "@/lib/domain/brand";
import { joinNoticeVisible, type NoticeViewerRole } from "@/lib/domain/notices";
import { dismissNotice } from "@/server/actions/day";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AccountMenu } from "@/components/layout/account-menu";
import { CopilotPanel } from "@/components/copilot/copilot-panel";
import { ConnectedHeader, isWeddingHomePath, type HeaderWedding } from "@/components/layout/connected-header";
export function AlertDock({
  initialToast = null,
  initialToastHref = null,
  initialToastId = null,
  initialToastSource = null,
  initialUnread = 0,
  inApp = true,
  calm = false,
  viewerRole = "vendor",
  leading,
  center,
  vaultHref = "/coffre-fort",
  menuRole = "vendor",
  menuName = "Compte",
  menuEmail = null,
  weddingHref = "/dashboard?all=1",
  weddings = [],
  coupleHomeId = null,
  fallbackName = "Ringlink",
  copilotAllowed = false,
  vendorUserId = null,
  children,
}: {
  initialToast?: string | null;
  initialToastHref?: string | null;
  initialToastId?: string | null;
  initialToastSource?: "wedding" | "grant" | "admin" | null;
  initialUnread?: number;
  inApp?: boolean;
  calm?: boolean;
  viewerRole?: NoticeViewerRole;
  leading?: ReactNode;
  center?: ReactNode;
  vaultHref?: string;
  menuRole?: "vendor" | "couple";
  menuName?: string;
  menuEmail?: string | null;
  weddingHref?: string;
  weddings?: HeaderWedding[];
  coupleHomeId?: string | null;
  fallbackName?: string;
  copilotAllowed?: boolean;
  vendorUserId?: string | null;
  children?: ReactNode;
}) {
  const me = useRef<string | null>(null);
  const timer = useRef<number | null>(null);
  const [userId, setUserId] = useState<string | null>(initialToast ? "known" : null);
  const [unread, setUnread] = useState(initialUnread);
  const blocked = initialToastSource === "admin";
  const [toast, setToast] = useState<string | null>(inApp && !blocked ? initialToast : null);
  const [toastHref, setToastHref] = useState<string | null>(inApp && !blocked ? initialToastHref : null);
  const [toastId, setToastId] = useState<string | null>(inApp && !blocked ? initialToastId : null);
  const [toastSource, setToastSource] = useState<"wedding" | "grant" | "admin" | null>(inApp && !blocked ? initialToastSource : null);
  const [open, setOpen] = useState(false);
  const [invites, setInvites] = useState<{ token: string; invited_role: string; title: string }[]>([]);

  function hideToast() {
    if (timer.current) window.clearTimeout(timer.current);
    if (toastId && toastSource) {
      sessionStorage.setItem("vow-dismissed", toastId);
      void dismissNotice(toastId, toastSource);
    }
    setToast(null);
    setToastHref(null);
    setToastId(null);
    setToastSource(null);
  }

  function showToast(body: string, href: string | null, id: string | null = null, source: "wedding" | "grant" | "admin" | null = null) {
    if (source === "admin") return;
    if (timer.current) window.clearTimeout(timer.current);
    setToast(presentStoredBrand(body));
    setToastHref(href);
    setToastId(id);
    setToastSource(source);
    timer.current = window.setTimeout(() => {
      if (id && source) {
        sessionStorage.setItem("vow-dismissed", id);
        void dismissNotice(id, source);
      }
      setToast(null);
      setToastHref(null);
      setToastId(null);
      setToastSource(null);
    }, 8000);
  }

  useEffect(() => {
    if (!initialToastId || !initialToastSource || initialToastSource === "admin") return;
    sessionStorage.setItem("vow-dismissed", initialToastId);
    void dismissNotice(initialToastId, initialToastSource);
  }, [initialToastId, initialToastSource]);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load(announce: boolean) {
      const { data: session } = await supabase.auth.getSession();
      const currentUserId = session.session?.user.id;
      if (!currentUserId) return;
      me.current = currentUserId;
      setUserId(currentUserId);
      if (session.session?.access_token) {
        await supabase.realtime.setAuth(session.session.access_token);
      }
      const [{ data: notes }, { data: offers }, { data: pendingInvites }] = await Promise.all([
        supabase
          .from("wedding_notifications")
          .select("id, body, created_at, author_id, wedding_id, kind")
          .order("created_at", { ascending: false })
          .limit(30),
        supabase.from("grant_notices").select("id, body, seen_at, activated_at").is("activated_at", null),
        supabase.rpc("my_pending_invitations"),
      ]);
      setInvites(pendingInvites ?? []);
      const { data: memberships } = await supabase.from("wedding_members").select("wedding_id, created_at").eq("user_id", currentUserId);
      const joinedAt = new Map((memberships ?? []).map((row) => [row.wedding_id, row.created_at]));
      const others = (notes ?? []).filter((note) =>
        joinNoticeVisible({
          body: note.body,
          authorId: note.author_id,
          viewerId: currentUserId,
          viewerRole,
          noticeAt: note.created_at,
          membershipAt: joinedAt.get(note.wedding_id) ?? null,
        }),
      );
      const ids = others.map((note) => note.id);
      const { data: reads } = ids.length
        ? await supabase.from("notification_reads").select("notification_id").in("notification_id", ids)
        : { data: [] };
      const seen = new Set((reads ?? []).map((row) => row.notification_id));
      const fresh = others.filter((note) => !seen.has(note.id));
      const pendingOffers = (offers ?? []).filter((offer) => !offer.seen_at);
      if (!active) return;
      setUnread(fresh.length + pendingOffers.length + (pendingInvites ?? []).length);
      const latestOffer = pendingOffers[0];
      const latestNote = fresh[0];
      const latest = latestOffer ?? latestNote;
      if (inApp && announce && latest && sessionStorage.getItem("vow-toast") !== latest.id) {
        sessionStorage.setItem("vow-toast", latest.id);
        const href =
          latestNote && !latestOffer && latestNote.kind === "message"
            ? `/mariage/${latestNote.wedding_id}/messages?avec=${latestNote.author_id}`
            : latestOffer
              ? "/nouveautes"
              : null;
        const source = latestOffer ? "grant" : "wedding";
        showToast(latest.body, href, latest.id, source);
      }
    }

    const channel = supabase.channel("wedding-alerts");
    void (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!active) return;
      const currentUserId = session.session?.user.id ?? null;
      if (currentUserId) {
        me.current = currentUserId;
        setUserId(currentUserId);
      }
      if (session.session?.access_token) {
        await supabase.realtime.setAuth(session.session.access_token);
      }
      if (!active) return;
      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "wedding_notifications" },
          (payload) => {
            const row = payload.new as { body?: string; author_id?: string; wedding_id?: string; kind?: string };
            if (!inApp || !row.body || !joinNoticeVisible({
              body: row.body,
              authorId: row.author_id ?? "",
              viewerId: me.current ?? "",
              viewerRole,
              noticeAt: new Date().toISOString(),
              membershipAt: null,
            })) return;
            const href = row.kind === "message" && row.wedding_id ? `/mariage/${row.wedding_id}/messages?avec=${row.author_id ?? ""}` : null;
            showToast(row.body, href, typeof payload.new === "object" && payload.new && "id" in payload.new ? String((payload.new as { id?: string }).id ?? "") : null, "wedding");
            setUnread((count) => count + 1);
          },
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "grant_notices" },
          (payload) => {
            const row = payload.new as { body?: string; user_id?: string };
            if (row.user_id && row.user_id !== me.current) return;
            if (!inApp || !row.body) return;
            showToast(row.body, "/nouveautes", typeof payload.new === "object" && payload.new && "id" in payload.new ? String((payload.new as { id?: string }).id ?? "") : null, "grant");
            setUnread((count) => count + 1);
          },
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "grant_notices" },
          () => {
            void load(false);
          },
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "invitations" },
          () => {
            void load(false);
          },
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notification_reads" },
          (payload) => {
            const row = payload.new as { user_id?: string };
            if (!row.user_id || row.user_id !== me.current) return;
            setUnread((count) => Math.max(0, count - 1));
          },
        )
        .subscribe();
      await load(true);
    })();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [inApp, viewerRole]);

  const routerPath = usePathname() ?? "";
  const [path, setPath] = useState(routerPath);
  useEffect(() => {
    const sync = () => setPath(window.location.pathname);
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [routerPath]);
  const [coupleMark, setCoupleMark] = useState(false);
  useEffect(() => {
    const sync = () => setCoupleMark(document.documentElement.hasAttribute("data-couple-home"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-couple-home"] });
    return () => observer.disconnect();
  }, [path]);
  const coupleHome = false;
  void coupleMark;
  void viewerRole;
  const dockClass = coupleHome
    ? "vow-hide-on-thread pointer-events-none fixed right-0 top-0 z-[60] md:static md:bg-transparent"
    : "vow-hide-on-thread pointer-events-none fixed inset-x-0 top-0 z-[60] border-b border-line bg-ivory pt-[env(safe-area-inset-top)] md:sticky md:pt-0";
  const dockProps = coupleHome ? {} : { "data-vow-appbar": "" };
  const homeBar = isWeddingHomePath(path);
  const header = (
    <ConnectedHeader
      role={menuRole}
      weddings={weddings}
      coupleHomeId={coupleHomeId}
      fallbackName={fallbackName}
    />
  );
  if (!userId && !toast) {
    return (
      <div data-vow-alert-dock="" {...dockProps} className={dockClass}>
        <div className="pointer-events-auto flex h-14 w-full items-center gap-2 px-3 md:mx-auto md:h-16 md:max-w-[1200px] md:px-6">
          <div className="min-w-0 flex-1">{header}</div>
          <div className="flex shrink-0 items-center justify-end">
            {menuRole === "vendor" ? <CopilotPanel allowed={copilotAllowed} weddingId={null} vendorUserId={vendorUserId} /> : null}
            <ThemeToggle />
            <AccountMenu vaultHref={vaultHref} role={menuRole} name={menuName} email={menuEmail} weddingHref={weddingHref} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div data-vow-alert-dock="" {...dockProps} className={dockClass}>
        <div className="pointer-events-auto flex h-14 w-full items-center gap-2 px-3 md:mx-auto md:h-16 md:max-w-[1200px] md:px-6">
          <div className="min-w-0 flex-1">{header}</div>
          <div className="flex shrink-0 items-center justify-end">
            {homeBar ? (
            <Link href="/messages" aria-label="Messages" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 17.5 4.5 20V7.5A2.5 2.5 0 0 1 7 5h10a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 17 16H8.2L6 17.5Z" />
              </svg>
            </Link>
            ) : null}
            {menuRole === "vendor" ? <CopilotPanel allowed={copilotAllowed} weddingId={null} vendorUserId={vendorUserId} /> : null}
            <ThemeToggle />
            <AccountMenu vaultHref={vaultHref} role={menuRole} name={menuName} email={menuEmail} weddingHref={weddingHref} />
          </div>
          <div className="relative hidden">
        <button
          type="button"
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition active:scale-95 hover:bg-ink/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          aria-label={
            calm
              ? unread > 0
                ? `Nouveautés, ${unread} nouvelle${unread > 1 ? "s" : ""}`
                : "Nouveautés"
              : unread > 0
                ? `Alertes, ${unread} non lue${unread > 1 ? "s" : ""}`
                : "Alertes"
          }
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5L6 16Z" />
            <path d="M10 19a2 2 0 0 0 4 0" />
          </svg>
          {unread > 0 ? (
            <span className={`absolute right-2 top-2 h-2 w-2 rounded-full ${calm ? "bg-ink" : "bg-danger"}`} aria-hidden="true" />
          ) : null}
        </button>
        {open ? (
          <div className="absolute right-0 top-12 z-50 w-80 rounded-3xl border border-line bg-paper p-4 shadow-lg">
            <p className="text-sm font-medium">Nouveautés</p>
            {invites.length > 0 ? (
              <div className="mt-3 space-y-3">
                {invites.map((invite) => (
                  <InviteDecisionCard key={invite.token} token={invite.token} title={invite.title} role={invite.invited_role} />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">Les invitations et les notifications sont ici.</p>
            )}
            <Link href="/nouveautes" className="mt-3 inline-flex min-h-11 items-center text-sm text-accent" onClick={() => setOpen(false)}>
              Ouvrir les nouveautés
            </Link>
          </div>
        ) : null}
          </div>
        </div>
      </div>
      {toast ? (
        <div role="status" className="mx-4 mb-2 mt-3 max-w-sm rounded-[12px] border border-line bg-paper px-4 py-4 text-sm leading-6 text-ink shadow-[0_8px_24px_rgba(18,20,23,0.06)] md:mx-auto md:mt-4 md:max-w-[1200px]">
          {toastHref ? <Link href={toastHref} className="block text-ink">{toast}</Link> : <p>{toast}</p>}
          <button type="button" className="mt-2 min-h-11 text-sm text-muted" onClick={hideToast}>
            Fermer
          </button>
        </div>
      ) : null}
    </>
  );
}
