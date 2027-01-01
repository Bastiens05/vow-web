import { getWeddingSpace } from "@/server/data";
import { createClient } from "@/lib/supabase/server";
import { savePhotoChoice } from "@/server/actions/photo-auth";
import { PHOTO_AUTH_VERSION } from "@/lib/domain/photo-publication";

export default async function PhotoAuthPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("photo_publication_choices" as never)
    .select("usage_site, usage_social, usage_ads, none_publication, details, withdrawn_at, created_at, author_id")
    .eq("wedding_id", id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as {
    usage_site: boolean;
    usage_social: boolean;
    usage_ads: boolean;
    none_publication: boolean;
    details: string;
    withdrawn_at: string | null;
    created_at: string;
    author_id: string;
  }[];
  const mine = rows.find((row) => row.author_id === space.session.userId);
  const vendor = space.members.find((member) => member.role === "vendor");
  return (
    <div className="mx-auto max-w-2xl px-5 py-8" style={{ color: "#1f2a22" }}>
      <h1>Publication des photos de votre mariage</h1>
      <p>
        {vendor?.fullName || "Le prestataire"} souhaite savoir s&apos;il peut publier certaines photos de votre mariage pour présenter son
        travail. Chacun d&apos;entre vous exprime son propre choix. Vous pouvez accepter tout ou partie des usages proposés, ou refuser
        toute publication : votre choix n&apos;a aucune incidence sur la prestation ni sur son prix.
      </p>
      {space.role === "couple" || space.actingAsCouple ? (
        <form action={savePhotoChoice} className="grid gap-3">
          <input type="hidden" name="wedding_id" value={id} />
          <p>J&apos;autorise {vendor?.fullName || "le prestataire"} à utiliser les photos où j&apos;apparais pour les usages suivants :</p>
          <label>
            <input type="checkbox" name="site" defaultChecked={mine?.usage_site} /> Site internet et portfolio
          </label>
          <label>
            <input type="checkbox" name="social" defaultChecked={mine?.usage_social} /> Réseaux sociaux
          </label>
          <label>
            <input type="checkbox" name="ads" defaultChecked={mine?.usage_ads} /> Publicité et concours
          </label>
          <label>
            <input type="checkbox" name="none" defaultChecked={mine?.none_publication} /> Aucune publication
          </label>
          <label>
            Précisions (facultatif)
            <textarea name="details" defaultValue={mine?.details ?? ""} placeholder="Photos à écarter ou autres restrictions" />
          </label>
          <button className="btn" type="submit">
            Enregistrer mon choix
          </button>
        </form>
      ) : (
        <p>Les choix du couple apparaissent ici après enregistrement.</p>
      )}
      <section>
        <h2>Mes autorisations photos</h2>
        {mine ? (
          <p>
            {mine.withdrawn_at
              ? `Votre autorisation a été retirée le ${mine.withdrawn_at.slice(0, 10)}.`
              : `Usages autorisés : ${[mine.usage_site ? "site" : null, mine.usage_social ? "réseaux" : null, mine.usage_ads ? "publicité" : null].filter(Boolean).join(", ") || "aucun"} — enregistré le ${mine.created_at.slice(0, 10)}. Version ${PHOTO_AUTH_VERSION}.`}
          </p>
        ) : (
          <p>Aucun choix enregistré. Aucune publication.</p>
        )}
      </section>
    </div>
  );
}
