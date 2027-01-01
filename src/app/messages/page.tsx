import type { Metadata } from "next";
import Link from "next/link";
import { InboxSidebar } from "@/components/messages/inbox-sidebar";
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
  const messages = active && !team ? await listMessages(active.weddingId, session.userId, session.userId) : [];
  return (
    <div className="mq-messages">
      <div className={`screen${opened ? "" : " is-home"}`}>
        <InboxSidebar threads={threads} filtre={filtre} activeId={active?.weddingId ?? null} queryBase="/messages" />
        <section className="conversation">
          {active ? (
            <>
              <header className="innerhead">
                <Link className="back mobileonly" href="/messages" aria-label="Retour aux messages">
                  ← <span>Messages</span>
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
              {active.prospect ? null : (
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
                      Planning partagé
                    </Link>
                  ) : null}
                </nav>
              )}
              {team ? (
                <>
                  <div className="msgs">
                    <p className="empty">Aucun message d&apos;équipe pour l&apos;instant.</p>
                  </div>
                  <div className="bottom">
                    <div className="composer">
                      <span className="plus" aria-hidden="true">
                        +
                      </span>
                      <div className="entry">
                        <textarea rows={1} placeholder="Message à l’équipe…" disabled aria-label="Message à l’équipe" />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <MessageThread
                  weddingId={active.weddingId}
                  vendorUserId={session.userId}
                  messages={messages}
                  variant="mockup"
                  placeholder={`Message à ${active.title}…`}
                />
              )}
            </>
          ) : (
            <p className="empty">Choisissez une conversation.</p>
          )}
        </section>
      </div>
    </div>
  );
}
