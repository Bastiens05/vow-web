import type { Metadata } from "next";
import { GalleryStudio } from "@/components/wedding/gallery-studio";
import { sortPhotos } from "@/lib/domain/gallery-catalog";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { loadGuestGallery } from "@/server/gallery-guest";
import { GuestPasswordForm } from "@/components/wedding/guest-password-form";

export const metadata: Metadata = { title: "Galerie" };

export default async function GuestGalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { token } = await params;
  const opened = await loadGuestGallery(decodeURIComponent(token));
  if (!opened.ok && opened.status === 401) {
    return <GuestPasswordForm token={token} error={(await searchParams).erreur ?? null} />;
  }
  if (!opened.ok) {
    return (
      <div className="mq-livraisons">
        <div className="wrap galerie-wrap">
          <h1>Galerie</h1>
          <p>{opened.error}</p>
        </div>
      </div>
    );
  }
  const wedding = opened.wedding;
  return (
    <GalleryStudio
      weddingId={opened.weddingId}
      title={wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : "Galerie"}
      weddingDate={wedding?.wedding_date ? formatLongDate(wedding.wedding_date) : null}
      photos={sortPhotos(opened.catalog.photos, "position")}
      presentation={opened.catalog.presentation}
      photographer={false}
      couple={false}
      guest
      guestDownload={opened.catalog.guestDownload}
      guestZip={opened.catalog.guestZip}
      guestFavorites={opened.catalog.guestFavorites}
      quotaLabel=""
      downloads={[]}
      coverId={opened.catalog.coverId}
      guestToken={token}
      invitePath={`/galerie/${token}`}
    />
  );
}
