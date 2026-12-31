import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { weddingTitle } from "@/lib/domain/format";
import { markDeliverySeen, setVendorShareConsent } from "@/server/actions/gallery";
import { loadGalleryState } from "@/server/gallery-state";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Vos photos sont livrées" };

export default async function DeliveryConsentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (!space.actingAsCouple) redirect(`/mariage/${id}/galerie`);
  const state = await loadGalleryState(id);
  return (
    <div className="mk-page">
      <MkBack href={`/mariage/${id}`} label="Mariage" />
      <h1>Vos photos sont livrées</h1>
      <p className="mk-muted">{weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}</p>
      <form
        style={{ marginTop: "1.4rem", display: "grid", gap: "0.8rem" }}
        action={async (formData) => {
          "use server";
          await setVendorShareConsent(id, formData.get("consent") === "on");
          await markDeliverySeen(id);
          redirect(`/mariage/${id}/galerie`);
        }}
      >
        <label>
          <input type="checkbox" name="consent" defaultChecked={false} /> J&apos;autorise l&apos;envoi de photos de notre
          mariage à nos prestataires
        </label>
        <p className="mk-muted">
          Si vous cochez cette case, votre photographe pourra envoyer à vos prestataires les photos qui les concernent,
          avec son crédit. Les moments et photos privés restent exclus.
        </p>
        <p className="mk-muted">Ce choix est facultatif et modifiable à tout moment dans vos réglages.</p>
        <button className="mk-btn" type="submit">
          Continuer vers ma galerie
        </button>
      </form>
      <p className="mk-muted">Avec ou sans cet accord, votre galerie complète reste accessible à vous deux.</p>
      {state.vendorShareConsent ? <p>Un accord est déjà enregistré. Vous pouvez le retirer dans vos réglages.</p> : null}
      <MkLegal>Droit à l&apos;image · galerie conservée 12 mois · ventes et rétractation 14 jours · RGPD</MkLegal>
    </div>
  );
}
