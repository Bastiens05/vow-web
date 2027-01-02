import Link from "next/link";
import { signOut } from "@/server/actions/auth";
import { BellIcon } from "@/components/vendor/desk-icons";
import { RealtimeRefresh } from "@/components/live/realtime-refresh";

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
  const bellLabel = unread > 0 ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications";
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
        <Link className="mqv-bell" href="/nouveautes" aria-label={bellLabel}>
          <BellIcon />
          {unread > 0 ? <span className="mqv-badge">{unread > 9 ? "9+" : unread}</span> : null}
        </Link>
        <form action={signOut} data-allow-readonly="">
          <button className="mqv-logout" type="submit">
            Se déconnecter
          </button>
        </form>
      </div>
    </header>
  );
}
