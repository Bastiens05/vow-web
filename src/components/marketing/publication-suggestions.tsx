import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { weddingTitle } from "@/lib/domain/format";

export async function PublicationSuggestions({ vendorUserId }: { vendorUserId: string }) {
  const weddings = (await listMyWeddings(vendorUserId)).filter((wedding) => !wedding.is_demo);
  const allowed = weddings.filter((wedding) => wedding.photo_publish_ok);
  const supabase = await createClient();
  const ids = allowed.map((wedding) => wedding.id);
  const { data: photos } = ids.length
    ? await supabase.from("gallery_photos" as never).select("id, wedding_id, file_name").in("wedding_id", ids)
    : { data: [] };
  return (
    <div>
      <p>Seules les photos des mariages dont l&apos;autorisation couvre cet usage vous sont proposées.</p>
      <p>Pour quel usage préparez-vous ce contenu ? Site internet et portfolio, réseaux sociaux, ou publicité et concours.</p>
      {allowed.length === 0 ? (
        <p>Aucune photo n&apos;est autorisée pour cet usage. Choisissez un autre usage ou utilisez vos propres contenus.</p>
      ) : (
        <ul>
          {allowed.map((wedding) => (
            <li key={wedding.id}>
              {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
              <small>
                {(photos as { wedding_id?: string }[] | null)?.filter((photo) => photo.wedding_id === wedding.id).length ?? 0} photo(s)
              </small>
            </li>
          ))}
        </ul>
      )}
      <p>Aucune réponse = aucune publication. Tant que les deux membres du couple n&apos;ont pas répondu, rien n&apos;est proposé.</p>
    </div>
  );
}
