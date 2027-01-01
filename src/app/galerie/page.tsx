import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canDeliver } from "@/lib/domain/trades";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { isVendorCategory } from "@/lib/domain/categories";
import { listMyWeddings } from "@/server/data";
import { loadGalleryCatalog } from "@/server/gallery-catalog";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Galeries" };

export default async function VendorGalleryHubPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const category = session.vendor?.category && isVendorCategory(session.vendor.category) ? session.vendor.category : null;
  if (!canDeliver("vendor", category)) redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const now = new Date().toISOString();
  const rows = await Promise.all(
    weddings.map(async (wedding) => {
      const catalog = await loadGalleryCatalog(wedding.id);
      const expired = Boolean(catalog.expiresAt && catalog.expiresAt < now);
      const status = expired ? "Expirée" : catalog.guestToken ? "Partagée" : "Brouillon";
      return { wedding, count: catalog.photos.length, status };
    }),
  );

  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <div className="head">
          <h1>Galeries</h1>
          <div className="galerie-actions">
            <Link className="galerie-btn" href="/espace/mariages/nouveau">
              Nouvelle galerie
            </Link>
            <Link className="galerie-btn" href="/galerie/import">
              Importer depuis Pixieset
            </Link>
          </div>
        </div>
        <div className="galerie-table" role="table">
          <div className="galerie-table-head" role="row">
            <span>Couple</span>
            <span>Date</span>
            <span>Photos</span>
            <span>Statut</span>
          </div>
          {rows.map((row) => (
            <Link key={row.wedding.id} className="galerie-table-row" href={`/mariage/${row.wedding.id}/galerie`}>
              <span>{weddingTitle(row.wedding.partner_one_name, row.wedding.partner_two_name)}</span>
              <span>{formatLongDate(row.wedding.wedding_date)}</span>
              <span>{row.count} photo{row.count > 1 ? "s" : ""}</span>
              <span>{row.status}</span>
            </Link>
          ))}
        </div>
        <p className="fine">Photos stockées dans l’Union européenne sur Cloudflare R2</p>
      </div>
    </div>
  );
}
