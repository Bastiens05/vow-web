import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { AddVendorInvite } from "@/components/wedding/invite-block";
import { MarkThreadRead } from "@/components/wedding/mark-thread-read";
import { MessageThread } from "@/components/wedding/message-thread";
import { ThreadFrame } from "@/components/wedding/thread-frame";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { vendorTradeLabel } from "@/lib/domain/categories";
import { formatParisClock } from "@/lib/domain/format";
import { threadHasUnread } from "@/lib/domain/message-reads";
import { threadBackHref } from "@/lib/domain/messages-nav";
import { publicObjectUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listMessages, messageReadIds } from "@/server/data";

export const metadata: Metadata = { title: "Messages" };

type Thread = {
  userId: string;
  name: string;
  role: string;
  avatar: string | null;
  excerpt: string;
  time: string;
  unread: boolean;
};

export default async function MessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avec?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const { data: recent } = await supabase
    .from("messages")
    .select("id, body, created_at, author_id, vendor_user_id")
    .eq("wedding_id", id)
    .order("created_at", { ascending: false })
    .limit(80);
  const history = (recent ?? []).map((row) => ({
    id: row.id,
    authorId: row.author_id,
    vendorUserId: row.vendor_user_id,
  }));
  const readIds = await messageReadIds(history.map((row) => row.id));
  const latest = new Map<string, { body: string; createdAt: string; authorId: string }>();
  for (const row of recent ?? []) {
    const key = row.vendor_user_id;
    if (!key || latest.has(key)) continue;
    latest.set(key, { body: row.body, createdAt: row.created_at, authorId: row.author_id });
  }
  const { data: logos } = vendors.length
    ? await supabase.from("vendor_profiles").select("user_id, logo_path").in("user_id", vendors.map((person) => person.user_id))
    : { data: [] as { user_id: string; logo_path: string | null }[] };
  const avatarOf = new Map(
    (logos ?? []).map((row) => [row.user_id, row.logo_path ? publicObjectUrl("vendor-media", row.logo_path) : null]),
  );
  const threads: Thread[] = couple
    ? vendors.map((person) => {
        const trade = vendorTradeLabel(person.category);
        const last = latest.get(person.user_id);
        return {
          userId: person.user_id,
          name: person.business_name || person.full_name || trade,
          role: trade,
          avatar: avatarOf.get(person.user_id) ?? null,
          excerpt: last ? excerptOf(last.body) : "",
          time: last ? threadTime(last.createdAt) : "",
          unread: threadUnread(history, person.user_id, space.session.userId, readIds, last?.authorId),
        };
      })
    : [
        {
          userId: space.session.userId,
          name: space.title,
          role: "Mariés",
          avatar: null,
          excerpt: latest.get(space.session.userId) ? excerptOf(latest.get(space.session.userId)!.body) : "",
          time: latest.get(space.session.userId) ? threadTime(latest.get(space.session.userId)!.createdAt) : "",
          unread: threadUnread(history, space.session.userId, space.session.userId, readIds, latest.get(space.session.userId)?.authorId),
        },
      ];
  const direct = !couple;
  const requested = direct ? space.session.userId : query.avec ?? "";
  const active = direct
    ? threads.find((thread) => thread.userId === space.session.userId) ?? threads[0] ?? null
    : threads.find((thread) => thread.userId === requested) ?? null;
  const open = direct || Boolean(active && query.avec === active.userId);
  const messages = active && open ? await listMessages(id, space.session.userId, couple ? active.userId : space.session.userId) : [];

  return (
    <div className={couple ? "md:grid md:h-[calc(100dvh-7rem)] md:grid-cols-[300px_minmax(0,1fr)]" : "md:h-[calc(100dvh-7rem)]"}>
      <RealtimeRefresh
        channel={`messages-picker-${id}`}
        subscriptions={[
          { table: "messages", event: "INSERT", filter: `wedding_id=eq.${id}` },
          { table: "message_reads", event: "INSERT" },
        ]}
      />
      {couple ? (
      <aside className={`${open ? "hidden md:flex" : "flex"} min-h-[70dvh] flex-col px-4 md:min-h-0 md:border-r md:border-line md:px-0`}>
        <div className="px-1 pb-3 pt-5">
          <h2 className="text-3xl font-semibold tracking-tight text-ink">Messages</h2>
          <p className="mt-1 text-sm leading-6 text-ink">Échanges avec vos prestataires</p>
        </div>
        {threads.length === 0 ? (
          <div className="px-1 pb-5">
            <p className="text-sm text-ink">Aucun prestataire pour l&apos;instant.</p>
            <AddVendorInvite weddingId={id} />
          </div>
        ) : (
          <ul className="flex-1 space-y-1 overflow-y-auto pb-4">
            {threads.map((thread) => {
              const selected = active?.userId === thread.userId;
              return (
                <li key={thread.userId}>
                  <Link
                    href={`/mariage/${id}/messages?avec=${thread.userId}`}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${selected ? "bg-accent-soft" : ""}`}
                  >
                    <RoundAvatar name={thread.name} src={thread.avatar} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-base font-medium text-ink">{thread.name}</span>
                        {thread.time ? <span className="shrink-0 text-xs text-ink/70">{thread.time}</span> : null}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className="truncate text-sm text-ink/80">{thread.excerpt || thread.role}</span>
                        {thread.unread ? <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Non lu" /> : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
      ) : null}
      {open && active ? (
        <ThreadFrame>
          <header className="flex shrink-0 items-center gap-2 border-b border-line bg-ivory px-1 pt-[env(safe-area-inset-top)] md:pt-0">
            <Link
              href={threadBackHref({
                role: couple ? "couple" : "vendor",
                actingAsCouple: space.actingAsCouple,
                weddingId: id,
              })}
              className="inline-flex h-11 items-center gap-1 px-2 text-base font-medium text-ink"
              aria-label="Retour aux messages"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden />
              <span>Retour</span>
            </Link>
            <RoundAvatar name={active.name} src={active.avatar} compact />
            <div className="min-w-0 py-2">
              <p className="truncate text-base font-medium text-ink">{active.name}</p>
              <p className="truncate text-sm text-muted">{active.role}</p>
            </div>
            <div className="ml-auto pr-2">
              <ThemeToggle />
            </div>
          </header>
          <MarkThreadRead
            weddingId={id}
            vendorUserId={couple ? active.userId : space.session.userId}
            cursor={messages.at(-1)?.id ?? ""}
            mobileOpen={open}
          />
          <MessageThread weddingId={id} vendorUserId={couple ? active.userId : space.session.userId} messages={messages} />
        </ThreadFrame>
      ) : couple ? (
        <p className="m-auto hidden max-w-xs px-6 text-center text-base text-ink md:block">Choisissez une conversation.</p>
      ) : null}
    </div>
  );
}

function RoundAvatar({ name, src, compact = false }: { name: string; src: string | null; compact?: boolean }) {
  const size = compact ? "h-9 w-9 text-sm" : "h-14 w-14 text-base";
  if (src) return <img src={src} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-[#c6a15b] font-medium text-[#121417]`}>
      {initials(name)}
    </span>
  );
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "V";
}

function threadUnread(
  messages: { id: string; authorId: string; vendorUserId: string | null }[],
  vendorUserId: string,
  viewerId: string,
  readIds: Set<string> | null,
  lastAuthorId: string | undefined,
) {
  if (!lastAuthorId) return false;
  if (!readIds) return lastAuthorId !== viewerId;
  return threadHasUnread(messages, vendorUserId, viewerId, readIds);
}

function excerptOf(body: string) {
  const clean = body.replace(/\s+/g, " ").trim();
  if (clean.length <= 22) return clean;
  return `${clean.slice(0, 22).trimEnd()}…`;
}

function threadTime(iso: string) {
  return formatParisClock(iso);
}
