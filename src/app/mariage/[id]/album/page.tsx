import type { Metadata } from "next";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { parisStamp } from "@/lib/domain/gallery-state";
import { createClient } from "@/lib/supabase/server";
import { approveAlbumPrint } from "@/server/actions/gallery";
import { loadGalleryState } from "@/server/gallery-state";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Votre album" };

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const state = await loadGalleryState(id);
  const supabase = await createClient();
  const { data: deliveries } = await supabase.from("deliveries").select("id").eq("wedding_id", id);
  const ids = (deliveries ?? []).map((row) => row.id);
  const { data: files } = ids.length
    ? await supabase.from("delivery_files").select("id, file_name").in("delivery_id", ids)
    : { data: [] };
  const chosen = state.selections[0]?.fileIds ?? [];
  const pages = (files ?? []).filter((file) => chosen.includes(file.id) || chosen.length === 0).slice(0, 8);
  return (
    <div className="mk-page">
      <MkBack href={`/mariage/${id}/selection`} label="Ma sélection" />
      <h1>Votre album</h1>
      <p className="mk-muted">Maquette · touchez une page pour la relire. Aucune fabrication avant votre bon pour impression.</p>
      <div className="mk-photos" style={{ marginTop: "1rem" }}>
        {pages.map((file, index) => (
          <figure key={file.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/deliveries/${file.id}`} alt={file.file_name} />
            <figcaption className="mk-chip">Page {index + 1}</figcaption>
          </figure>
        ))}
      </div>
      {space.actingAsCouple ? (
        state.batApprovedAt ? (
          <p style={{ marginTop: "1.2rem" }}>
            Bon pour impression enregistré le {parisStamp(new Date(state.batApprovedAt))} par {state.batApprovedBy}.
          </p>
        ) : (
          <form
            action={async () => {
              "use server";
              await approveAlbumPrint(id);
            }}
            style={{ marginTop: "1.2rem" }}
          >
            <button className="mk-btn" type="submit">
              Bon pour impression
            </button>
            <p className="mk-muted">Votre accord sera enregistré avec la date et l&apos;heure.</p>
          </form>
        )
      ) : (
        <p className="mk-muted">Export Dreambooks : partenariat à venir. Export ZIP manuel.</p>
      )}
      <MkLegal>Droit à l&apos;image · galerie conservée 12 mois · ventes et rétractation 14 jours · RGPD</MkLegal>
    </div>
  );
}
