import type { Metadata } from "next";
import Link from "next/link";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { InboxSidebar } from "@/components/messages/inbox-sidebar";
import { MarkThreadRead } from "@/components/wedding/mark-thread-read";
import { MessageThread } from "@/components/wedding/message-thread";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { vendorAvatarName, vendorInitials } from "@/lib/domain/vendor-avatar";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listMessages, type InboxThread } from "@/server/data";
import { loadVendorLogos } from "@/server/vendor-logos";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avec?: string; vue?: string; fil?: string; nouveau?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const logos = await loadVendorLogos(
    vendors.map((person) => person.user_id),
    id,
  );
  const team = query.vue === "equipe" || query.fil === "equipe";
  const requestedVendor = query.avec || (query.fil && query.fil !== "equipe" ? query.fil : "");
  const host = vendors.find((person) => person.user_id === requestedVendor) ?? vendors[0] ?? null;
  const vendorUserId = couple ? requestedVendor || host?.user_id || "" : space.session.userId;
  const vendorName = vendorAvatarName(host?.business_name, host?.full_name);
  const trade = host?.category && isVendorCategory(host.category) ? categoryLabel(host.category) : "Prestataire";
  const messages = vendorUserId ? await listMessages(id, space.session.userId, vendorUserId, team ? "team" : "couple") : [];
  const title = couple ? (team ? "Équipe du mariage" : vendorName) : space.title;
  const placeholder = couple ? `Message à ${team ? "l’équipe" : vendorName.split(" ")[0] || vendorName}…` : `Message à ${space.title}…`;
  const opened = Boolean(query.fil || query.vue || query.avec);
  const picking = couple && query.nouveau === "1";
  const threads: InboxThread[] = couple
    ? [
        ...vendors.map((person) => ({
          weddingId: person.user_id,
          title: vendorAvatarName(person.business_name, person.full_name),
          body: person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire",
          createdAt: new Date().toISOString(),
          unread: false,
          photo: logos.get(person.user_id) ?? null,
          initials: vendorInitials(vendorAvatarName(person.business_name, person.full_name)),
          dateLabel: "",
          place: "",
          prospect: false,
          hasTeam: true,
          leadId: null,
        })),
        {
          weddingId: "equipe",
          title: "Équipe du mariage",
          body: "Prestataires et mariés",
          createdAt: new Date().toISOString(),
          unread: false,
          photo: null,
          initials: "EQ",
          dateLabel: "",
          place: "",
          prospect: false,
          hasTeam: true,
          leadId: null,
        },
      ]
    : [];

  return (
    <div className={`mq-messages${couple ? " coupleview" : ""}`}>
      <RealtimeRefresh
        channel={`messages-picker-${id}`}
        subscriptions={[{ table: "message_reads", event: "INSERT" }]}
      />
      <div className={`screen${couple && !opened && !picking ? " is-home" : ""}`}>
        {couple ? (
          <InboxSidebar
            threads={threads}
            filtre="tous"
            activeId={team ? "equipe" : vendorUserId}
            queryBase={`/mariage/${id}/messages`}
            backHref="/espace"
            backLabel="Accueil"
            showFilters={false}
            newHref={`/mariage/${id}/messages?nouveau=1`}
          />
        ) : null}
        <section className="conversation" style={couple ? undefined : { gridColumn: "1 / -1" }}>
          {picking ? (
            <div className="picker">
              <header className="innerhead">
                <Link className="back" href={`/mariage/${id}/messages`} aria-label="Retour aux messages">
                  ← Messages
                </Link>
              </header>
              <h1>Nouveau message</h1>
              <p className="empty">Choisissez un prestataire.</p>
              <nav className="list" aria-label="Prestataires">
                {vendors.map((person) => (
                  <Link
                    key={person.user_id}
                    className="convrow"
                    href={`/mariage/${id}/messages?fil=${person.user_id}&avec=${person.user_id}`}
                  >
                    {logos.get(person.user_id) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="avatar" src={logos.get(person.user_id) ?? ""} alt="" />
                    ) : (
                      <span className="avatar">{vendorInitials(vendorAvatarName(person.business_name, person.full_name))}</span>
                    )}
                    <span className="content">
                      <span className="name">{vendorAvatarName(person.business_name, person.full_name)}</span>
                    </span>
                  </Link>
                ))}
              </nav>
            </div>
          ) : (
          <>
          <header className="innerhead">
            <Link className="back" href={couple ? `/mariage/${id}/messages` : "/messages"} aria-label="Retour aux messages">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Messages</span>
            </Link>
            <div className="person">
              {couple && host && !team ? (
                logos.get(host.user_id) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar" src={logos.get(host.user_id) ?? ""} alt="" />
                ) : (
                  <span className="avatar">{vendorInitials(vendorAvatarName(host.business_name, host.full_name))}</span>
                )
              ) : couple ? null : (
                <span className="avatar">{space.title.slice(0, 1)}</span>
              )}
              <span className="grow">
                <h1>{title}</h1>
                {couple ? null : <span className="subtitle">{trade}</span>}
              </span>
            </div>
            <Link className="icon" href={`/mariage/${id}`} aria-label="Options de la conversation">
              <span className="dots">···</span>
            </Link>
          </header>
          <nav className={`tabs${team ? " teamtab" : ""}`} aria-label="Conversations du mariage">
            <Link
              className={team ? "" : "on"}
              href={couple ? `/mariage/${id}/messages?fil=${vendorUserId}&avec=${vendorUserId}` : `/mariage/${id}/messages`}
            >
              {couple ? vendorName : "Couple"}
            </Link>
            <Link
              className={team ? "on" : ""}
              href={couple ? `/mariage/${id}/messages?fil=equipe&vue=equipe&avec=${vendorUserId}` : `/mariage/${id}/messages?vue=equipe`}
            >
              Équipe
            </Link>
          </nav>
          {vendorUserId ? (
            <MarkThreadRead weddingId={id} vendorUserId={vendorUserId} cursor={messages.at(-1)?.id ?? ""} mobileOpen />
          ) : null}
          {vendorUserId ? (
            <MessageThread
              weddingId={id}
              vendorUserId={vendorUserId}
              userId={space.session.userId}
              messages={messages}
              variant="mockup"
              placeholder={placeholder}
              showAuthors={team}
              channel={team ? "team" : "couple"}
              avatars={Object.fromEntries(logos)}
            />
          ) : (
            <p className="empty">Aucune conversation pour l&apos;instant.</p>
          )}
          </>
          )}
        </section>
      </div>
    </div>
  );
}
