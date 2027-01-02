import type { Metadata } from "next";
import Link from "next/link";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { albumFavoriteLabel } from "@/lib/domain/gallery-album";
import { lightroomList, sortPhotos } from "@/lib/domain/gallery-catalog";
import { parisStamp } from "@/lib/domain/gallery-state";
import { loadAlbumSettings } from "@/server/gallery-activity";
import { loadGalleryCatalog } from "@/server/gallery-catalog";
import { getWeddingSpace } from "@/server/data";
import { validateAlbumSelection } from "@/server/actions/album";

export const metadata: Metadata = { title: "Ma sélection" };

export default async function SelectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const catalog = await loadGalleryCatalog(id);
  const album = await loadAlbumSettings(id);
  const photos = sortPhotos(catalog.photos, "position");
  const favorites = photos.filter((photo) => photo.favorite);
  const exportList = lightroomList(photos);
  return (
    <div className="mk-page">
      <MkBack href={`/mariage/${id}/galerie`} label="Galerie" />
      <h1>Ma sélection</h1>
      <p className="mk-muted">Marquez les photos de l&apos;album. Le photographe fixe la limite. {albumFavoriteLabel(favorites.length, album.limit)}.</p>
      <div className="mk-photos" style={{ marginTop: "1rem" }}>
        {photos.map((photo) => (
          <figure key={photo.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/galerie/photo/${photo.id}?mariage=${id}&v=thumb`} alt={photo.name} />
            <figcaption className="mk-chip">{photo.favorite ? "Dans l'album" : photo.name}</figcaption>
          </figure>
        ))}
      </div>
      {space.actingAsCouple || space.role === "couple" ? (
        album.validatedAt ? (
          <p style={{ marginTop: "1.2rem" }}>Sélection validée le {parisStamp(new Date(album.validatedAt))}.</p>
        ) : (
          <form
            action={async () => {
              "use server";
              await validateAlbumSelection(id);
            }}
            style={{ marginTop: "1.2rem" }}
          >
            <button className="mk-btn" type="submit">
              Valider ma sélection
            </button>
          </form>
        )
      ) : (
        <p className="mk-muted" style={{ marginTop: "1.2rem" }}>
          {album.validatedAt ? "Le couple a validé sa sélection." : "En attente de la validation du couple."}
        </p>
      )}
      {exportList ? (
        <p style={{ marginTop: "1rem" }}>
          <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportList)}`} download="selection-lightroom.txt">
            Export Lightroom
          </a>
        </p>
      ) : null}
      <p>
        <Link href={`/mariage/${id}/album`}>Voir la maquette de l&apos;album</Link>
      </p>
      <MkLegal>Les photos privées restent disponibles pour votre sélection. Elles ne sont pas partagées avec vos invités.</MkLegal>
    </div>
  );
}
