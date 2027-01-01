import type { Metadata } from "next";
import Link from "next/link";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { MarkThreadRead } from "@/components/wedding/mark-thread-read";
import { MessageThread } from "@/components/wedding/message-thread";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listMessages } from "@/server/data";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avec?: string; vue?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const host = vendors[0] ?? null;
  const vendorUserId = couple ? query.avec || host?.user_id || "" : space.session.userId;
  const team = query.vue === "equipe";
  const vendorName = host?.full_name || host?.business_name || "Prestataire";
  const trade = host?.category && isVendorCategory(host.category) ? categoryLabel(host.category) : "Prestataire";
  const messages = vendorUserId && !team ? await listMessages(id, space.session.userId, vendorUserId) : [];
  const title = couple ? (team ? "Équipe du mariage" : vendorName) : space.title;
  const placeholder = couple ? `Message à ${team ? "l’équipe" : vendorName.split(" ")[0] || vendorName}…` : `Message à ${space.title}…`;

  return (
    <div className={`mq-messages${couple ? " coupleview" : ""}`}>
      <RealtimeRefresh
        channel={`messages-picker-${id}`}
        subscriptions={[
          { table: "messages", event: "INSERT", filter: `wedding_id=eq.${id}` },
          { table: "message_reads", event: "INSERT" },
        ]}
      />
      <div className="screen">
        <section className="conversation" style={{ gridColumn: "1 / -1" }}>
          <header className="innerhead">
            <Link className="back" href={couple ? "/espace" : "/messages"} aria-label="Retour">
              ← <span>{couple ? "Accueil" : "Messages"}</span>
            </Link>
            <div className="person">
              {couple ? null : <span className="avatar">{space.title.slice(0, 1)}</span>}
              <span className="grow">
                <h1>{title}</h1>
                {couple ? null : (
                  <span className="subtitle">
                    {trade}
                  </span>
                )}
              </span>
            </div>
            <Link className="icon" href={couple ? `/mariage/${id}` : `/mariage/${id}`} aria-label="Options de la conversation">
              <span className="dots">···</span>
            </Link>
          </header>
          {couple ? (
            <nav className={`tabs${team ? " teamtab" : ""}`} aria-label="Conversations du mariage">
              <Link className={team ? "" : "on"} href={`/mariage/${id}/messages`}>
                {vendorName.split(" ")[0] || "Prestataire"}
              </Link>
              <Link className={team ? "on" : ""} href={`/mariage/${id}/messages?vue=equipe`}>
                Équipe
              </Link>
            </nav>
          ) : (
            <nav className={`tabs${team ? " teamtab" : ""}`} aria-label="Conversations du mariage">
              <Link className={team ? "" : "on"} href={`/mariage/${id}/messages`}>
                Couple
              </Link>
              <Link className={team ? "on" : ""} href={`/mariage/${id}/messages?vue=equipe`}>
                Équipe
              </Link>
            </nav>
          )}
          {vendorUserId ? (
            <MarkThreadRead
              weddingId={id}
              vendorUserId={vendorUserId}
              cursor={messages.at(-1)?.id ?? ""}
              mobileOpen
            />
          ) : null}
          {team ? (
            <div className="msgs">
              <p className="empty">Aucun message d&apos;équipe pour l&apos;instant.</p>
            </div>
          ) : vendorUserId ? (
            <MessageThread
              weddingId={id}
              vendorUserId={vendorUserId}
              messages={messages}
              variant="mockup"
              placeholder={placeholder}
              showAuthors={team}
            />
          ) : (
            <p className="empty">Aucune conversation pour l&apos;instant.</p>
          )}
        </section>
      </div>
    </div>
  );
}
