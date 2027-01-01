import type { Metadata } from "next";
import { CoupleGallery } from "@/components/wedding/couple-gallery";
import { faceBubblesEnabled } from "@/lib/domain/gallery-state";
import { weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { loadGalleryState } from "@/server/gallery-state";
import { canAccessPrivateGallery } from "@/lib/domain/gallery-access";
import { forbidden } from "next/navigation";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Galerie" };

export default async function GalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const allowed = canAccessPrivateGallery({
    couple: space.actingAsCouple || space.role === "couple",
    vendorCategory: space.session.vendor?.category,
  });
  if (!allowed) forbidden();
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
      moment: "Couple",
    }));
  return (
    <CoupleGallery
      weddingId={id}
      title={weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}
      files={items}
      state={state}
      photographerName={space.session.vendor?.business_name || "le photographe"}
      facesEnabled={faceBubblesEnabled() && state.facesEnabled}
      couple={space.actingAsCouple}
    />
  );
}
