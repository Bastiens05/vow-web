"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NotificationBell } from "@/components/alerts/notification-bell";
import { publicNoticeBody } from "@/lib/domain/message-codec";
import { createClient } from "@/lib/supabase/client";

export function AlertDock({
  initialToast = null,
  initialToastHref = null,
  initialUnread = 0,
  inApp = true,
  calm = false,
}: {
  initialToast?: string | null;
  initialToastHref?: string | null;
  initialUnread?: number;
  inApp?: boolean;
  calm?: boolean;
}) {
  const me = useRef<string | null>(null);
  const timer = useRef<number | null>(null);
  const [userId, setUserId] = useState<string | null>(initialToast ? "known" : null);
  const [unread, setUnread] = useState(initialUnread);
  const [toast, setToast] = useState<string | null>(inApp ? initialToast : null);
  const [toastHref, setToastHref] = useState<string | null>(inApp ? initialToastHref : null);

  function showToast(body: string, href: string | null) {
    if (timer.current) window.clearTimeout(timer.current);
    setToast(body);
    setToastHref(href);
    timer.current = window.setTimeout(() => {
      setToast(null);
      setToastHref(null);
    }, 3000);
  }

  useEffect(() => {
    if (!toast) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setToast(null);
      setToastHref(null);
    }, 3000);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [toast]);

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
      const [{ data: notes }, { data: offers }, { data: signups }, { data: pendingInvites }] = await Promise.all([
        supabase
          .from("wedding_notifications")
          .select("id, body, created_at, author_id, wedding_id, kind, recipient_user_id")
          .order("created_at", { ascending: false })
          .limit(30),
        supabase.from("grant_notices").select("id, body, seen_at, activated_at").is("activated_at", null),
        supabase.from("admin_notices").select("id, body, href").order("created_at", { ascending: false }).limit(10),
        supabase.rpc("my_pending_invitations"),
      ]);
      const signupIds = (signups ?? []).map((notice) => notice.id);
      const { data: seenSignups } = signupIds.length
        ? await supabase.from("admin_notice_reads").select("notice_id").in("notice_id", signupIds)
        : { data: [] };
      const seenSignupIds = new Set((seenSignups ?? []).map((row) => row.notice_id));
      const freshSignups = (signups ?? []).filter((notice) => !seenSignupIds.has(notice.id));
      const others = (notes ?? []).filter(
        (note) =>
          note.recipient_user_id === currentUserId ||
          (note.recipient_user_id == null && note.author_id !== currentUserId && note.kind !== "message"),
      );
      const ids = others.map((note) => note.id);
      const { data: reads } = ids.length
        ? await supabase.from("notification_reads").select("notification_id").in("notification_id", ids)
        : { data: [] };
      const seen = new Set((reads ?? []).map((row) => row.notification_id));
      const freshNotes = others.filter((note) => !seen.has(note.id));
      let openRequests = 0;
      if (freshNotes.some((note) => note.body.includes("vous demande"))) {
        const { count } = await supabase
          .from("wedding_document_requests")
          .select("id", { count: "exact", head: true })
          .in("status", ["needed", "correction"]);
        openRequests = count ?? 0;
      }
      const fresh = freshNotes.filter((note) => openRequests > 0 || !note.body.includes("vous demande"));
      const pendingOffers = (offers ?? []).filter((offer) => !offer.seen_at);
      if (!active) return;
      setUnread(fresh.length + pendingOffers.length + freshSignups.length + (pendingInvites ?? []).length);
      const latestSignup = freshSignups[0];
      const latestOffer = pendingOffers[0];
      const latestNote = fresh[0];
      const latest = latestSignup ?? latestOffer ?? latestNote;
      if (inApp && announce && latest && sessionStorage.getItem("vow-toast") !== latest.id) {
        sessionStorage.setItem("vow-toast", latest.id);
        const href = latestSignup
          ? latestSignup.href
          : latestNote && !latestSignup && !latestOffer && latestNote.kind === "message"
            ? `/mariage/${latestNote.wedding_id}/messages?avec=${latestNote.author_id}`
            : null;
        showToast(publicNoticeBody(latest.body), href);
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
            const row = payload.new as {
              body?: string;
              author_id?: string;
              wedding_id?: string;
              kind?: string;
              recipient_user_id?: string | null;
            };
            const forMe =
              row.recipient_user_id === me.current ||
              (row.recipient_user_id == null && row.author_id !== me.current && row.kind !== "message");
            if (!forMe || !row.body) return;
            if (inApp) {
              const href = row.kind === "message" && row.wedding_id ? `/mariage/${row.wedding_id}/messages?avec=${row.author_id ?? ""}` : null;
              showToast(publicNoticeBody(row.body), href);
            }
            void load(false);
          },
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          () => {
            void load(false);
          },
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "admin_notices" },
          (payload) => {
            const row = payload.new as { body?: string; href?: string };
            if (!inApp || !row.body) return;
            showToast(row.body, row.href || "/admin");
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
            showToast(row.body, "/nouveautes");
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

    const poll = window.setInterval(() => {
      void load(false);
    }, 8000);

    return () => {
      active = false;
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [inApp]);

  if (!userId && !toast) return null;

  return (
    <>
      <NotificationBell initialUnread={unread} variant="dock" calm={calm} />
      {toast ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-6 z-40 rounded-3xl bg-ink px-4 py-4 text-sm leading-6 text-ivory shadow-lg md:bottom-auto md:left-6 md:right-auto md:top-24 md:max-w-sm"
        >
          {toastHref ? (
            <Link href={toastHref} className="block text-ivory">
              {toast}
            </Link>
          ) : (
            <p>{toast}</p>
          )}
          <button
            type="button"
            className="mt-2 text-xs text-ivory/80"
            onClick={() => {
              if (timer.current) window.clearTimeout(timer.current);
              setToast(null);
              setToastHref(null);
            }}
          >
            Fermer
          </button>
        </div>
      ) : null}
    </>
  );
}
