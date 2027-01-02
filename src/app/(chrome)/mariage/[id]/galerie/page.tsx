import type { Metadata } from "next";
import { forbidden } from "next/navigation";
import dynamic from "next/dynamic";
import { CoupleGallery } from "@/components/wedding/couple-gallery";

const GalleryStudio = dynamic(() => import("@/components/wedding/gallery-studio").then((mod) => mod.GalleryStudio));
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { galleryQuotaLabel, galleryQuotaState, sortPhotos } from "@/lib/domain/gallery-catalog";
import { faceBubblesEnabled } from "@/lib/domain/gallery-state";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { GALLERY_MOMENTS } from "@/lib/domain/gallery-state";
import { galleryQuotaPlan } from "@/lib/domain/plans";
import { laterFeatureEnabled } from "@/lib/domain/release-flags";
import { createClient } from "@/lib/supabase/server";
import { loadAlbumSettings, recordGalleryActivity } from "@/server/gallery-activity";
import { loadGalleryCatalog, signGalleryPhotos, vendorGalleryUsedBytes } from "@/server/gallery-catalog";
import { loadGalleryState } from "@/server/gallery-state";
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

  if (!laterFeatureEnabled("gallery") && process.env.VERCEL_ENV === "production") {
    const supabase = await createClient();
    const { data: deliveries } = await supabase.from("deliveries").select("id").eq("wedding_id", id);
    const ids = (deliveries ?? []).map((row) => row.id);
    const { data: files } = ids.length
      ? await supabase.from("delivery_files").select("id, file_name, mime_type").in("delivery_id", ids)
      : { data: [] };
    const state = await loadGalleryState(id);
    const items = (files ?? [])
      .filter((file) => file.mime_type.startsWith("image/"))
      .map((file) => ({
        id: file.id,
        name: file.file_name,
        href: `/api/deliveries/${file.id}`,
        moment: galleryMoment(file.file_name),
      }));
    return (
      <CoupleGallery
        weddingId={id}
        title={weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}
        weddingDate={formatLongDate(space.wedding.wedding_date)}
        files={items}
        state={state}
        photographerName={space.session.vendor?.business_name || "le photographe"}
        facesEnabled={faceBubblesEnabled() && state.facesEnabled}
        couple={space.actingAsCouple}
      />
    );
  }

  const catalog = await loadGalleryCatalog(id);
  const album = await loadAlbumSettings(id);
  if (couple) {
    await recordGalleryActivity({
      weddingId: id,
      kind: "open",
      actor: space.session.profile.full_name || "Couple",
    });
  }
  const photos = await signGalleryPhotos(sortPhotos(catalog.photos, "position"));
  const quotaPlan = photographer ? galleryQuotaPlan(space.session.billing) : null;
  const [usedBytes, weddings] = photographer
    ? await Promise.all([
        vendorGalleryUsedBytes(space.session.userId),
        listMyWeddings(space.session.userId).then((rows) => rows.filter((wedding) => !wedding.is_demo)),
      ])
    : [0, []];
  const quota = quotaPlan ? galleryQuotaState(quotaPlan, usedBytes) : null;
  return (
    <GalleryStudio
      weddingId={id}
      title={weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}
      weddingDate={formatLongDate(space.wedding.wedding_date)}
      photos={photos}
      photographer={photographer}
      couple={couple}
      guestDownload={catalog.guestDownload}
      guestZip={catalog.guestZip}
      shareActive={Boolean(catalog.guestToken)}
      guestFavorites={catalog.guestFavorites}
      quotaLabel={photographer ? galleryQuotaLabel(quotaPlan, usedBytes, Math.max(weddings.length, 1)) : ""}
      quotaWarn={Boolean(quota?.warn)}
      quotaBlocked={Boolean(quota?.blocked)}
      quotaPlan={quotaPlan}
      downloads={catalog.downloads}
      coverId={catalog.coverId}
      presentation={catalog.presentation}
      facesEnabled={faceBubblesEnabled()}
      albumLimit={album.limit}
      albumValidated={Boolean(album.validatedAt)}
      invitePath={couple && catalog.guestToken ? `/galerie/${catalog.guestToken}/invitation` : null}
      share={
        photographer
          ? {
              token: catalog.guestToken,
              download: catalog.guestDownload,
              zip: catalog.guestZip,
              favorites: catalog.guestFavorites,
              expiresAt: catalog.expiresAt,
              hasPassword: Boolean(catalog.guestPasswordHash),
            }
          : undefined
      }
    />
  );
}

function galleryMoment(fileName: string): string {
  const head = fileName.split("/")[0] ?? "";
  return (GALLERY_MOMENTS as readonly string[]).includes(head) ? head : "Couple";
}
