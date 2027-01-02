"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { BellIcon } from "@/components/vendor/desk-icons";
import { formatDateTime } from "@/lib/domain/format";
import { publicNoticeBody } from "@/lib/domain/message-codec";
import {
  notificationForUser,
  notificationTarget,
  type NotificationPanelItem,
} from "@/lib/domain/notification-panel";
import { createClient } from "@/lib/supabase/client";
import { markAllNotificationsRead, markNotificationRead } from "@/server/actions/notifications";

type Variant = "desk" | "dock" | "couple";

export function NotificationBell({
  initialUnread = 0,
  variant = "desk",
  calm = false,
}: {
  initialUnread?: number;
  variant?: Variant;
  calm?: boolean;
}) {
  const router = useRouter();
  const panelId = useId();
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const me = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<NotificationPanelItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    me.current = userId;
    if (session.session?.access_token) await supabase.realtime.setAuth(session.session.access_token);
    const [{ data: notes }, { data: offers }, { data: signups }, { data: invites }] = await Promise.all([
      supabase
        .from("wedding_notifications")
        .select("id, body, created_at, author_id, wedding_id, kind, recipient_user_id")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("grant_notices").select("id, body, created_at, seen_at, activated_at").is("activated_at", null),
      supabase.from("admin_notices").select("id, body, href, created_at").order("created_at", { ascending: false }).limit(10),
      supabase.rpc("my_pending_invitations"),
    ]);
    const mine = (notes ?? []).filter((note) => notificationForUser(note, userId));
    const ids = mine.map((note) => note.id);
    const { data: reads } = ids.length
      ? await supabase.from("notification_reads").select("notification_id").in("notification_id", ids)
      : { data: [] };
    const seen = new Set((reads ?? []).map((row) => row.notification_id));
    const signupIds = (signups ?? []).map((notice) => notice.id);
    const { data: seenSignups } = signupIds.length
      ? await supabase.from("admin_notice_reads").select("notice_id").in("notice_id", signupIds)
      : { data: [] };
    const seenSignupIds = new Set((seenSignups ?? []).map((row) => row.notice_id));
    const next: NotificationPanelItem[] = [
      ...(invites ?? []).map((invite) => ({
        id: `invite:${invite.token}`,
        body: invite.title ? `Invitation · ${invite.title}` : "Invitation en attente",
        href: "/nouveautes",
        createdAt: new Date().toISOString(),
        unread: true,
        kind: "invite" as const,
      })),
      ...(signups ?? [])
        .filter((notice) => !seenSignupIds.has(notice.id))
        .map((notice) => ({
          id: `admin:${notice.id}`,
          body: notice.body,
          href: notice.href || "/admin",
          createdAt: notice.created_at,
          unread: true,
          kind: "admin" as const,
        })),
      ...(offers ?? []).map((offer) => ({
        id: `offer:${offer.id}`,
        body: offer.body,
        href: "/nouveautes",
        createdAt: offer.created_at,
        unread: !offer.seen_at,
        kind: "offer" as const,
      })),
      ...mine.map((note) => ({
        id: note.id,
        body: publicNoticeBody(note.body),
        href: notificationTarget(note.kind, note.wedding_id, note.author_id),
        createdAt: note.created_at,
        unread: !seen.has(note.id),
        kind: "note" as const,
      })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const unreadNotes = mine.filter((note) => !seen.has(note.id)).length;
    const pendingOffers = (offers ?? []).filter((offer) => !offer.seen_at).length;
    const freshSignups = (signups ?? []).filter((notice) => !seenSignupIds.has(notice.id)).length;
    setUnread(unreadNotes + pendingOffers + freshSignups + (invites ?? []).length);
    setItems(next.slice(0, 12));
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    const channel = supabase.channel(`notify-bell-${variant}`);
    void (async () => {
      await load();
      if (!active) return;
      channel
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "wedding_notifications" }, () => {
          void load();
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notification_reads" }, () => {
          void load();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "invitations" }, () => {
          void load();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "grant_notices" }, () => {
          void load();
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "admin_notices" }, () => {
          void load();
        })
        .subscribe();
    })();
    const poll = window.setInterval(() => {
      void load();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [load, variant]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const focusables = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []).filter(
        (node) => node.tabIndex !== -1,
      );
    const first = focusables()[0];
    first?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const nodes = focusables();
      if (nodes.length === 0) return;
      const firstNode = nodes[0]!;
      const lastNode = nodes[nodes.length - 1]!;
      if (event.shiftKey && document.activeElement === firstNode) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && document.activeElement === lastNode) {
        event.preventDefault();
        firstNode.focus();
      }
    }

    function onPointer(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  const bellLabel = calm
    ? unread > 0
      ? `Nouveautés, ${unread} nouvelle${unread > 1 ? "s" : ""}`
      : "Nouveautés"
    : unread > 0
      ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}`
      : "Notifications";

  async function openItem(item: NotificationPanelItem) {
    if (item.kind === "note" && item.unread) {
      await markNotificationRead(item.id);
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, unread: false } : row)));
      setUnread((count) => Math.max(0, count - 1));
    }
    setOpen(false);
    router.push(item.href);
  }

  return (
    <div className={`rl-bell rl-bell-${variant}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={variant === "desk" ? "mqv-bell" : "rl-bell-button"}
        aria-label={bellLabel}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((value) => {
            const next = !value;
            if (next) {
              setLoading(true);
              void load().finally(() => setLoading(false));
            }
            return next;
          });
        }}
      >
        {variant === "desk" ? (
          <BellIcon />
        ) : (
          <svg viewBox="0 0 24 24" className="rl-bell-icon" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5L6 16Z" />
            <path d="M10 19a2 2 0 0 0 4 0" />
          </svg>
        )}
        {unread > 0 ? (
          <span className={variant === "desk" ? "mqv-badge" : "rl-notify-badge"} aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <>
          <button type="button" className="rl-bell-backdrop" aria-label="Fermer les notifications" onClick={() => setOpen(false)} />
          <div
            ref={panelRef}
            id={panelId}
            className="rl-bell-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className="rl-bell-panel-head">
              <h2 id={titleId}>Notifications</h2>
              {items.some((item) => item.unread) ? (
                <button
                  type="button"
                  className="rl-bell-mark"
                  onClick={() => {
                    void markAllNotificationsRead().then(() => {
                      setUnread(0);
                      setItems((current) => current.map((item) => ({ ...item, unread: false })));
                    });
                  }}
                >
                  Tout marquer comme lu
                </button>
              ) : null}
            </div>
            <div className="rl-bell-panel-list">
              {loading && items.length === 0 ? <p className="rl-bell-empty">Chargement…</p> : null}
              {!loading && items.length === 0 ? (
                <p className="rl-bell-empty">
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                    <path d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
                    <path d="M10 19a2 2 0 0 0 4 0" />
                  </svg>
                  Aucune notification
                </p>
              ) : null}
              {items.length > 0 ? (
                <ul>
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`rl-bell-item${item.unread ? " is-unread" : ""}`}
                        onClick={() => {
                          void openItem(item);
                        }}
                      >
                        <span className="rl-bell-dot" aria-hidden="true" />
                        <span className="rl-bell-item-copy">
                          <span className="rl-bell-item-body">{item.body}</span>
                          <span className="rl-bell-item-time">{formatDateTime(item.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <Link href="/nouveautes" className="rl-bell-all" onClick={() => setOpen(false)}>
              Tout voir
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
