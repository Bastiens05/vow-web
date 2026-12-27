import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { DownloadAll } from "@/components/wedding/download-all";
import { GalleryManager } from "@/components/wedding/gallery-manager";
import { formatFileSize, formatLongDate } from "@/lib/domain/format";
import { isVendorCategory } from "@/lib/domain/categories";
import { canDeliver } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Galerie" };

function tradeCategory(category: string | null | undefined) {
  return category && isVendorCategory(category) ? category : null;
}

function canOpenGallery(actingAsCouple: boolean, category: string | null | undefined): boolean {
  if (actingAsCouple) return true;
  return canDeliver("vendor", tradeCategory(category));
}

function linkClosed(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return Date.parse(expiresAt) < Date.now();
}

export default async function GalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const category = space.session.vendor?.category;
  const allowed = canOpenGallery(space.actingAsCouple, category);
  if (!allowed) {
    return (
      <Card>
        <h2 className="text-3xl font-semibold tracking-tight">Galerie</h2>
        <p className="mt-2 text-sm text-muted">Cette galerie est réservée au couple, au photographe et au vidéaste.</p>
      </Card>
    );
  }
  const supabase = await createClient();
  const { data: deliveries } = await supabase.from("deliveries").select("*").eq("wedding_id", id).order("created_at", { ascending: false });
  const deliveryIds = (deliveries ?? []).map((delivery) => delivery.id);
  const { data: files } = deliveryIds.length
    ? await supabase.from("delivery_files").select("*").in("delivery_id", deliveryIds)
    : { data: [] };
  const openFiles = (files ?? []).filter((file) => {
    const delivery = (deliveries ?? []).find((item) => item.id === file.delivery_id);
    return delivery ? !linkClosed(delivery.expires_at) : false;
  });
  const canUpload = !space.actingAsCouple && canDeliver("vendor", tradeCategory(category));
  const coupleView = space.actingAsCouple;
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-8">
      <Card>
        <h2 className="text-3xl font-semibold tracking-tight">Galerie</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          {coupleView
            ? "Le travail terminé publié par le photographe ou le vidéaste. Les fichiers restent en haute définition, avec un téléchargement en un clic."
            : "Publiez le travail terminé directement aux mariés. Les originaux restent en haute définition. Une publication publique est un autre geste, avec le droit à l'image."}
        </p>
        <div className="mt-4">
          <DownloadAll href={`/api/mariage/${id}/galerie`} count={openFiles.length} />
        </div>
      </Card>
      {(deliveries ?? []).length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            {coupleView ? "Aucun travail n'a encore été publié." : "Aucun fichier publié pour l'instant."}
          </p>
        </Card>
      ) : null}
      {(deliveries ?? []).map((delivery) => {
        const expired = linkClosed(delivery.expires_at);
        const rows = (files ?? []).filter((file) => file.delivery_id === delivery.id);
        return (
          <Card key={delivery.id} className="space-y-3">
            <h3 className="text-xl font-semibold">{delivery.title}</h3>
            <p className="text-sm text-muted">
              {delivery.expires_at ? `Jusqu'au ${formatLongDate(delivery.expires_at)}` : "Sans date de fin"}
              {expired ? " · Lien expiré" : " · Publié aux mariés"}
            </p>
            <ul className="space-y-2">
              {rows.map((file) => (
                <li key={file.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm">{file.file_name} · {formatFileSize(file.size_bytes)}</span>
                  {expired ? (
                    <span className="text-sm text-muted">Indisponible</span>
                  ) : (
                    <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm" href={`/api/deliveries/${file.id}`}>
                      Télécharger
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {canUpload && space.session.vendor ? (
        <GalleryManager weddingId={id} userId={space.session.userId} vendorId={space.session.vendor.id} />
      ) : null}
    </div>
  );
}
