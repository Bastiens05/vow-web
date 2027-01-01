import type { Metadata } from "next";
import Link from "next/link";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { extraSelectionCents, parisStamp } from "@/lib/domain/gallery-state";
import { formatEuros } from "@/lib/domain/money";
import { createClient } from "@/lib/supabase/server";
import { toggleSelectionPhoto, validateSelection } from "@/server/actions/gallery";
import { loadGalleryState } from "@/server/gallery-state";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Ma sélection" };

export default async function SelectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const state = await loadGalleryState(id);
  const supabase = await createClient();
  const { data: deliveries } = await supabase.from("deliveries").select("id").eq("wedding_id", id);
  const ids = (deliveries ?? []).map((row) => row.id);
  const { data: files } = ids.length
    ? await supabase.from("delivery_files").select("id, file_name").in("delivery_id", ids)
    : { data: [] };
  const selection = state.selections[0];
  return (
    <div className="mk-page">
      <MkBack href={`/mariage/${id}/galerie`} label="Galerie" />
      <h1>Ma sélection</h1>
      <p className="mk-muted">Une sélection commune, depuis vos deux téléphones, sans saisir d&apos;e-mail.</p>
      {state.selections.map((item) => (
        <p key={item.key} className="mk-line">
          <span style={{ flex: 1 }}>
            {item.label} · {item.fileIds.length} / {item.quotaMax}
          </span>
        </p>
      ))}
      <div className="mk-photos" style={{ marginTop: "1rem" }}>
        {(files ?? []).map((file) => {
          const inside = selection?.fileIds.includes(file.id);
          return (
            <figure key={file.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/deliveries/${file.id}`} alt={file.file_name} />
              {space.actingAsCouple && selection ? (
                <form
                  action={async () => {
                    "use server";
                    await toggleSelectionPhoto(id, selection.key, file.id);
                  }}
                >
                  <button className="mk-chip" type="submit">
                    {inside ? "Dans l'album" : "Ajouter à l'album"}
                  </button>
                </form>
              ) : null}
            </figure>
          );
        })}
      </div>
      {selection && space.actingAsCouple ? (
        <form
          action={async () => {
            "use server";
            await validateSelection(id, selection.key);
          }}
          style={{ marginTop: "1.2rem" }}
        >
          <p>
            Photos supplémentaires : {formatEuros(extraSelectionCents(selection))}. La validation est horodatée et
            conservée comme preuve.
          </p>
          {selection.validatedAt ? (
            <p>
              Validée le {parisStamp(new Date(selection.validatedAt))} par {selection.validatedBy}.
            </p>
          ) : (
            <button className="mk-btn" type="submit">
              Valider ma sélection
            </button>
          )}
        </form>
      ) : null}
      <p>
        <Link href={`/mariage/${id}/album`}>Voir la maquette de l&apos;album</Link>
      </p>
      <MkLegal>Les photos privées restent disponibles pour votre sélection. Elles ne sont pas partagées avec vos invités.</MkLegal>
    </div>
  );
}
