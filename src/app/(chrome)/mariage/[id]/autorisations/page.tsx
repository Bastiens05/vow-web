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
  const vendorName = vendor?.fullName || "Le prestataire";
  const vendorEmail = space.session.vendor?.contact_email || "l'e-mail du prestataire";
  const weddingLabel = `${space.wedding.partner_one_name} & ${space.wedding.partner_two_name}`;
  const couple = space.role === "couple" || space.actingAsCouple;
  return (
    <div className="mx-auto max-w-2xl px-5 py-8" style={{ color: "#1f2a22", background: "#f5f1e8" }}>
      <h1>Publication des photos de votre mariage</h1>
      <p>
        {vendorName} souhaite savoir s&apos;il peut publier certaines photos de votre mariage pour présenter son travail. Chacun
        d&apos;entre vous exprime son propre choix. Vous pouvez accepter tout ou partie des usages proposés, ou refuser toute
        publication : votre choix n&apos;a aucune incidence sur la prestation ni sur son prix.
      </p>
      <p>Vous pouvez modifier ou retirer votre choix à tout moment, depuis cette page.</p>
      {couple ? (
        <form action={savePhotoChoice} className="grid gap-3">
          <input type="hidden" name="wedding_id" value={id} />
          <p>
            J&apos;autorise {vendorName} à utiliser les photos où j&apos;apparais pour les usages suivants{" "}
            <em>(cases non cochées)</em> :
          </p>
          <label>
            <input type="checkbox" name="site" defaultChecked={mine?.usage_site} /> <strong>Site internet et portfolio</strong> : sur
            le site et dans le portfolio de {vendorName}.
          </label>
          <label>
            <input type="checkbox" name="social" defaultChecked={mine?.usage_social} /> <strong>Réseaux sociaux</strong> : sur les
            comptes officiels de {vendorName}.
          </label>
          <label>
            <input type="checkbox" name="ads" defaultChecked={mine?.usage_ads} /> <strong>Publicité et concours</strong> : dans des
            publicités, des supports promotionnels ou pour des concours.
          </label>
          <label>
            <input type="checkbox" name="none" defaultChecked={mine?.none_publication} /> <strong>Aucune publication</strong> :
            aucune des photos où j&apos;apparais ne doit être publiée.
          </label>
          <p className="fine">
            Chaque usage est indépendant : en autoriser un n&apos;autorise pas les autres. « Aucune publication » décoche les autres
            cases et ne peut pas être combiné avec elles.
          </p>
          <label>
            Précisions (facultatif)
            <textarea name="details" defaultValue={mine?.details ?? ""} placeholder="Photos à écarter ou autres restrictions" />
            <small>Indiquez par exemple si vous ne souhaitez pas que vos noms ou le lieu du mariage apparaissent.</small>
          </label>
          <section>
            <h2>Texte de l&apos;autorisation</h2>
            <blockquote>
              <p>
                Au titre du droit au respect de la vie privée et du droit à l&apos;image (article 9 du Code civil), vous consentez,
                pour les seuls usages que vous avez choisis, à ce que {vendorName} utilise les photos de {weddingLabel} sur
                lesquelles vous êtes reconnaissable, afin de présenter son activité. Les photos publiées sur internet sont
                accessibles dans le monde entier.
              </p>
              <p>
                Cette autorisation est gratuite et vaut jusqu&apos;à son retrait. Les photos ne peuvent être ni vendues, ni cédées à
                des tiers, ni utilisées d&apos;une manière dégradante. Ringlink n&apos;obtient aucun droit de publier ces photos pour
                son propre compte.
              </p>
              <p>
                Cette autorisation ne porte que sur votre propre image. Pour tout invité reconnaissable, {vendorName} recueille son
                accord propre ou rend cette personne non reconnaissable de manière effective avant toute publication. Les photos
                montrant un mineur reconnaissable ne sont pas publiées sans l&apos;accord distinct du ou des titulaires de
                l&apos;autorité parentale ; une autorisation donnée ici par le couple ne remplace pas cet accord.
              </p>
              <p>
                Vous pouvez modifier ou retirer votre autorisation à tout moment, depuis votre espace Ringlink ou en écrivant à{" "}
                {vendorEmail}. Le retrait arrête tout nouvel usage des photos concernées. {vendorName} retire alors les photos de ses
                supports qu&apos;il contrôle. Il ne peut pas toujours supprimer les copies déjà partagées par d&apos;autres personnes,
                mais il fait ce qui est raisonnablement possible. Le retrait ne remet pas en cause les utilisations faites auparavant
                avec votre accord.
              </p>
              <p>
                {vendorName} est responsable du traitement de vos données. Il fonde la publication sur votre consentement (article
                6.1.a du RGPD) et utilise Ringlink, son sous-traitant, pour gérer cette autorisation. Ces données sont conservées
                pendant la durée de l&apos;autorisation, puis 5 ans pour en conserver la preuve. Vous disposez des droits
                d&apos;accès, de rectification, d&apos;effacement, de limitation, d&apos;opposition et de portabilité, que vous pouvez
                exercer auprès de {vendorEmail}. Vous pouvez également saisir la CNIL (www.cnil.fr).
              </p>
              <p>Cette autorisation ne concerne pas la remise des photos à votre couple dans votre galerie privée.</p>
            </blockquote>
          </section>
          <button className="btn" type="submit">
            Enregistrer mon choix
          </button>
        </form>
      ) : (
        <>
          <p>
            <strong>Bouton prestataire :</strong> Ajouter une autorisation de publication des photos
          </p>
          <p>
            Cette autorisation est présentée séparément au couple. Vous êtes responsable du recueil des autorisations nécessaires
            pour les personnes photographiées.
          </p>
          <p>Les choix du couple apparaissent ici après enregistrement.</p>
        </>
      )}
      <section>
        <h2>Mes autorisations photos</h2>
        {mine ? (
          <>
            <p>
              {mine.withdrawn_at
                ? `Votre autorisation a été retirée le ${mine.withdrawn_at.slice(0, 10)}.`
                : `Usages autorisés : ${[mine.usage_site ? "site internet et portfolio" : null, mine.usage_social ? "réseaux sociaux" : null, mine.usage_ads ? "publicité et concours" : null].filter(Boolean).join(", ") || "aucun"} — enregistré le ${mine.created_at.slice(0, 10)}. Version ${PHOTO_AUTH_VERSION}.`}
            </p>
            {couple && !mine.withdrawn_at ? (
              <form action={savePhotoChoice} className="grid gap-2">
                <input type="hidden" name="wedding_id" value={id} />
                <input type="hidden" name="withdraw" value="on" />
                <input type="hidden" name="none" value="on" />
                <p>
                  Retirer votre autorisation ? {vendorName} ne pourra plus faire aucun nouvel usage des photos où vous apparaissez.
                </p>
                <button className="btn" type="submit">
                  Retirer mon autorisation
                </button>
              </form>
            ) : null}
          </>
        ) : (
          <p>Aucun choix enregistré. Aucune publication.</p>
        )}
      </section>
    </div>
  );
}
