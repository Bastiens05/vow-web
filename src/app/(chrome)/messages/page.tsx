import type { Metadata } from "next";
import Link from "next/link";
import { InboxSidebar } from "@/components/messages/inbox-sidebar";
import { MarkThreadRead } from "@/components/wedding/mark-thread-read";
import { MessageThread } from "@/components/wedding/message-thread";
import { listInbox, listMessages } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Messages" };

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; fil?: string; vue?: string }>;
}) {
  const session = await requireSession();
  const query = await searchParams;
  const threads = await listInbox(session.userId);
  const filtre = query.filtre ?? "tous";
  const opened = Boolean(query.fil);
  const active =
    threads.find((thread) => thread.weddingId === query.fil && !thread.leadId) ??
    threads.find((thread) => !thread.leadId) ??
    null;
  const team = query.vue === "equipe";
  const messages = active ? await listMessages(active.weddingId, session.userId, session.userId, team ? "team" : "couple") : [];
  return (
    <div className="mq-messages">
      <div className={`screen${opened ? "" : " is-home"}`}>
        <InboxSidebar threads={threads} filtre={filtre} activeId={opened ? (active?.weddingId ?? null) : null} queryBase="/messages" />
        <section className="conversation">
          {active ? (
            <>
              <header className="innerhead">
                <Link className="back" href="/messages" aria-label="Retour aux messages">
                  ← Messages
                </Link>
                <div className="person">
                  {active.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="avatar" src={active.photo} alt="" />
                  ) : (
                    <span className="avatar">{active.initials}</span>
                  )}
                  <span className="grow">
                    <h1>{active.title}</h1>
                    <span className="subtitle">
                      {active.dateLabel}
                      {active.place ? ` · ${active.place}` : ""}
                    </span>
                  </span>
                </div>
                <Link className="icon" href={`/mariage/${active.weddingId}`} aria-label="Options de la conversation">
                  <span className="dots">···</span>
                </Link>
              </header>
              {active.leadId ? null : (
                <nav className={`tabs${team ? " teamtab" : ""}`} aria-label="Conversations du mariage">
                  <Link className={team ? "" : "on"} href={`/messages?fil=${active.weddingId}`} aria-current={team ? undefined : "page"}>
                    Couple
                  </Link>
                  <Link
                    className={team ? "on" : ""}
                    href={`/messages?fil=${active.weddingId}&vue=equipe`}
                    aria-current={team ? "page" : undefined}
                  >
                    Équipe
                  </Link>
                  {team ? (
                    <Link className="planning" href={`/mariage/${active.weddingId}/planning`}>
                      <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                      Planning partagé
                    </Link>
                  ) : null}
                </nav>
              )}
              {active.leadId ? null : (
                <MarkThreadRead
                  weddingId={active.weddingId}
                  vendorUserId={session.userId}
                  cursor={messages.at(-1)?.id ?? ""}
                  mobileOpen={opened}
                />
              )}
              <MessageThread
                weddingId={active.weddingId}
                vendorUserId={session.userId}
                userId={session.userId}
                messages={messages}
                variant="mockup"
                channel={team ? "team" : "couple"}
                placeholder={team ? "Message à l’équipe…" : `Message à ${active.title}…`}
                showAuthors={team}
              />
            </>
          ) : (
            <p className="empty">Choisissez une conversation.</p>
          )}
        </section>
      </div>
    </div>
  );
}
