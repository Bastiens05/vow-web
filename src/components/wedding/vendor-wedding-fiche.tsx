import Link from "next/link";
import { DeskTop, DeskTrial } from "@/components/vendor/desk-chrome";
import { WeddingTabs } from "@/components/wedding/wedding-tabs";

export { WEDDING_TABS, weddingTabId } from "@/lib/domain/wedding-tabs";

export function VendorWeddingFiche({
  weddingId,
  title,
  meta,
  status,
  trial,
  unread,
  children,
}: {
  weddingId: string;
  title: string;
  meta: string;
  status: string;
  trial: string | null;
  unread: number;
  children: React.ReactNode;
}) {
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
            <Link className="mqv-chip" href={`/mariage/${weddingId}/galerie`}>
              Livrer
            </Link>
          </div>
        </div>
        <WeddingTabs weddingId={weddingId} />
        <div className="mqv-fiche-body">{children}</div>
      </div>
    </div>
  );
}
