import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { sortPhotos } from "@/lib/domain/gallery-catalog";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { loadGuestGallery } from "@/server/gallery-guest";
import { GuestPasswordForm } from "@/components/wedding/guest-password-form";
import { signGalleryPhotos } from "@/server/gallery-catalog";
import { recordGalleryActivity } from "@/server/gallery-activity";
import { serviceClient } from "@/server/service";

const GalleryStudio = dynamic(() => import("@/components/wedding/gallery-studio").then((mod) => mod.GalleryStudio));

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
  await recordGalleryActivity({ weddingId: opened.weddingId, kind: "open", actor: "Invité" });
  return (
    <GalleryStudio
      weddingId={opened.weddingId}
      title={wedding ? weddingTitle(wedding.partner_one_name, wedding.partner_two_name) : "Galerie"}
      weddingDate={wedding?.wedding_date ? formatLongDate(wedding.wedding_date) : null}
      photos={await signGalleryPhotos(sortPhotos(opened.catalog.photos, "position"), serviceClient() ?? undefined)}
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
