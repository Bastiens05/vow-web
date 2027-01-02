import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GalleryHub } from "@/components/wedding/gallery-hub";
import { canDeliver } from "@/lib/domain/trades";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { isVendorCategory } from "@/lib/domain/categories";
import { listMyWeddings } from "@/server/data";
import { galleryActivityCounts } from "@/server/gallery-activity";
import { galleryCatalogExists, loadGalleryCatalog } from "@/server/gallery-catalog";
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
      const counts = await galleryActivityCounts(wedding.id);
      const created = (await galleryCatalogExists(wedding.id)) || catalog.photos.length > 0;
      const expired = Boolean(catalog.expiresAt && catalog.expiresAt < now);
      const status = expired ? "Expirée" : catalog.guestToken ? "Partagée" : "Brouillon";
      const cover = catalog.photos.find((photo) => photo.id === catalog.coverId) ?? catalog.photos[0];
      return {
        id: wedding.id,
        title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
        date: formatLongDate(wedding.wedding_date),
        count: catalog.photos.length,
        status: created ? status : "À créer",
        created,
        thumb: cover ? `/api/galerie/photo/${cover.id}?mariage=${wedding.id}&v=thumb` : null,
        opens: counts.opens,
        views: counts.views,
        downloads: counts.downloads || catalog.downloads.length,
      };
    }),
  );

  return <GalleryHub rows={rows} />;
}
