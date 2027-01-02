import Link from "next/link";
import { DeskTop, DeskTrial } from "@/components/vendor/desk-chrome";
import { WeddingTabs } from "@/components/wedding/wedding-tabs";
import { getTrade } from "@/trades";

export { WEDDING_TABS, weddingTabId, weddingTabsFor } from "@/lib/domain/wedding-tabs";

export function VendorWeddingFiche({
  weddingId,
  title,
  meta,
  status,
  trial,
  unread,
  category = "photographer",
  children,
}: {
  weddingId: string;
  title: string;
  meta: string;
  status: string;
  trial: string | null;
  unread: number;
  category?: string | null;
  children: React.ReactNode;
}) {
  const trade = getTrade(category);
  return (
    <div className="mqv mqv-fiche">
      <DeskTrial text={trial} />
      <div className="mqv-shell">
        <DeskTop backHref="/espace" backLabel="Accueil" unread={unread} />
        <div className="mqv-fiche-head">
          <div>
            <p className="mqv-kicker">Fiche mariage</p>
            <h1>{title}</h1>
            <p className="mqv-meta">{meta}</p>
            <p className="mqv-status">{status}</p>
          </div>
          <div className="mqv-quick">
            <Link className="mqv-chip is-primary" href={`/mariage/${weddingId}/messages`}>
              Écrire au couple
            </Link>
            <Link className="mqv-chip" href={`/mariage/${weddingId}/jour`}>
              Planning
            </Link>
            {trade.wedding.showDeliver ? (
              <Link className="mqv-chip" href={trade.wedding.deliverHref(weddingId)}>
                {trade.wedding.deliverLabel}
              </Link>
            ) : null}
          </div>
        </div>
        <WeddingTabs weddingId={weddingId} tabs={trade.wedding.tabs} />
        <div className="mqv-fiche-body">{children}</div>
      </div>
    </div>
  );
}
