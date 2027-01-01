import type { Metadata } from "next";
import { GalleryStudio } from "@/components/wedding/gallery-studio";
import { sortPhotos } from "@/lib/domain/gallery-catalog";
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
  return (
    <GalleryStudio
      weddingId={opened.weddingId}
      title="Galerie"
      photos={sortPhotos(opened.catalog.photos, "position")}
      presentation={opened.catalog.presentation}
      photographer={false}
      couple={false}
      guest
      guestDownload={opened.catalog.guestDownload}
      quotaLabel=""
      downloads={[]}
      coverId={opened.catalog.coverId}
      guestToken={token}
      invitePath={`/galerie/${token}`}
    />
  );
}
