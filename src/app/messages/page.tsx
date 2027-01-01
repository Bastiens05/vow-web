import type { Metadata } from "next";
import Link from "next/link";
import { MessageThread } from "@/components/wedding/message-thread";
import { listInbox, listMessages } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Messages" };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ filtre?: string; fil?: string }> }) {
  const session = await requireSession();
  const query = await searchParams;
  const threads = await listInbox(session.userId);
  const filtre = query.filtre ?? "tous";
  const active = threads.find((thread) => thread.weddingId === query.fil) ?? threads[0] ?? null;
  const messages = active ? await listMessages(active.weddingId, session.userId, session.userId) : [];
  return (
    <div className="mq-messages">
      <div className={`screen${active ? "" : " is-home"}`}>
        <aside className="sidebar">
          <div className="top">
            <Link className="back" href="/espace">
              ← Accueil
            </Link>
          </div>
          <div className="title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
            <h1>Messages</h1>
          </div>
          <nav className="filters" style={{ display: "flex", gap: 8, margin: "16px 0" }}>
            {[
              ["tous", "Tous", "/messages"],
              ["couples", "Couples", "/messages?filtre=couples"],
              ["equipes", "Équipes", "/messages?filtre=equipes"],
              ["prospects", "Prospects", "/messages?filtre=prospects"],
            ].map(([id, label, href]) => (
              <Link key={id} href={href} className={filtre === id ? "on" : ""} style={{ padding: "8px 12px", borderRadius: 999, background: filtre === id ? "#fff" : "transparent" }}>
                {label}
              </Link>
            ))}
          </nav>
          {threads.length === 0 ? <p>Aucune conversation</p> : null}
          {threads.map((thread) => (
            <Link key={thread.weddingId} href={`/messages?fil=${thread.weddingId}`} style={{ display: "block", padding: "12px 0", borderBottom: "1px solid rgba(31,42,34,.08)" }}>
              <strong>{thread.title}</strong>
              <div style={{ color: "#5f6e65", fontSize: 14 }}>{thread.body}</div>
            </Link>
          ))}
        </aside>
        <section className="conversation" style={{ padding: 28, display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
          {active ? (
            <>
              <h2>{active.title}</h2>
              <MessageThread weddingId={active.weddingId} vendorUserId={session.userId} messages={messages} />
            </>
          ) : (
            <p>Choisissez une conversation.</p>
          )}
        </section>
      </div>
    </div>
  );
}
