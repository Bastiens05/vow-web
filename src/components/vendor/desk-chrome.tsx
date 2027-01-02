import Link from "next/link";
import { signOut } from "@/server/actions/auth";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";
import { NotificationBell } from "@/components/alerts/notification-bell";

export function DeskTrial({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="mqv-trial">{text}</p>;
}

export function DeskTop({
  backHref,
  backLabel,
  unread,
}: {
  backHref?: string;
  backLabel?: string;
  unread: number;
}) {
  return (
    <header className="mqv-top">
      <RealtimeRefresh
        channel="desk-bell"
        subscriptions={[
          { table: "wedding_notifications", event: "INSERT" },
          { table: "notification_reads", event: "INSERT" },
          { table: "messages", event: "INSERT" },
        ]}
      />
      {backHref ? (
        <Link className="mqv-back" href={backHref}>
          <span aria-hidden="true">←</span>
          {backLabel ?? "Accueil"}
        </Link>
      ) : (
        <Link className="mqv-logo" href="/espace">
          RINGLINK
        </Link>
      )}
      <div className="mqv-top-actions">
        <NotificationBell initialUnread={unread} variant="desk" />
        <form action={signOut} data-allow-readonly="">
          <button className="mqv-logout" type="submit">
            Se déconnecter
          </button>
        </form>
      </div>
    </header>
  );
}
