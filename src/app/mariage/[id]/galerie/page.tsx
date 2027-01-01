import type { Metadata } from "next";
import { forbidden } from "next/navigation";
import { GalleryStudio } from "@/components/wedding/gallery-studio";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { galleryQuotaLabel, sortPhotos } from "@/lib/domain/gallery-catalog";
import { weddingTitle } from "@/lib/domain/format";
import { effectiveVendorPlan } from "@/lib/domain/plans";
import { loadGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace, listMyWeddings } from "@/server/data";

export const metadata: Metadata = { title: "Galerie" };

export default async function GalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const photographer = !space.actingAsCouple && space.session.vendor?.category === "photographer";
  const couple = space.actingAsCouple || space.role === "couple";
  const allowed = canAccessPrivateGallery({
    couple,
    vendorCategory: space.session.vendor?.category,
  });
  if (!allowed) forbidden();
  const catalog = await loadGalleryCatalog(id);
  const photos = sortPhotos(catalog.photos, "exif");
  const billing = space.session.billing;
  const paid = billing?.plan === "essentiel" || billing?.plan === "pro" || billing?.plan === "studio";
  const quotaPlan = photographer ? (paid ? effectiveVendorPlan(billing?.plan) : "gratuit") : null;
  const usedBytes = catalog.photos.reduce((sum, photo) => sum + photo.size, 0);
  const weddings = photographer ? (await listMyWeddings(space.session.userId)).filter((wedding) => !wedding.is_demo) : [];
  return (
    <GalleryStudio
      weddingId={id}
      title={weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}
      photos={photos}
      photographer={photographer}
      couple={couple}
      quotaLabel={photographer ? galleryQuotaLabel(quotaPlan, usedBytes, Math.max(weddings.length, 1)) : ""}
      downloads={catalog.downloads}
      coverId={catalog.coverId}
      share={
        photographer
          ? {
              token: catalog.guestToken,
              download: catalog.guestDownload,
              expiresAt: catalog.expiresAt,
              hasPassword: Boolean(catalog.guestPasswordHash),
            }
          : undefined
      }
    />
  );
}
