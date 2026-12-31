import type { Metadata } from "next";
import Link from "next/link";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { listInbox } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Messages" };

export default async function InboxPage() {
  const session = await requireSession();
  const threads = await listInbox(session.userId);
  const couple = session.profile.role === "couple";
  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <RealtimeRefresh
        channel="inbox-messages"
        subscriptions={[
          { table: "messages", event: "INSERT" },
          { table: "message_reads", event: "INSERT" },
        ]}
      />
      <h1>Messages</h1>
      <p className="mk-muted">Une ligne par mariage. Les fils Couple et Équipe restent séparés.</p>
      {threads.length === 0 ? <p>Aucune conversation</p> : null}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {threads.map((thread) => (
          <li key={thread.weddingId}>
            <Link href={`/mariage/${thread.weddingId}/messages`} className="mk-line">
              <span style={{ flex: 1 }}>
                {thread.title}
                <small className="mk-muted" style={{ display: "block" }}>
                  {thread.body}
                </small>
              </span>
              {thread.unread ? <span aria-label="Non lu">●</span> : null}
            </Link>
          </li>
        ))}
      </ul>
      {!couple ? <p className="mk-muted">Les actions IA restent des boutons dans le fil, jamais un envoi automatique.</p> : null}
      <MkLegal>Conversations conservées 3 ans après le dernier échange. Signaler un abus depuis le menu du fil.</MkLegal>
    </div>
  );
}
