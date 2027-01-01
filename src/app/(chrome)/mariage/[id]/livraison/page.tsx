import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { MqBack } from "@/components/studio/mq-back";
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
    <div className="mq-livraisons">
      <div className="wrap">
        <header className="top">
          <MqBack href={`/mariage/${id}`} label="Mariage" />
        </header>
        <Image src="/mockup/couple.jpg" alt="" width={1200} height={440} sizes="100vw" quality={60} style={{ width: "100%", height: 220, objectFit: "cover", borderRadius: 16 }} />
        <h1 style={{ fontWeight: 300, fontSize: 40, marginTop: 18 }}>Vos photos sont livrées</h1>
        <p style={{ color: "#5f6e65" }}>{weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)}</p>
        <form style={{ marginTop: 18 }}
          action={async (formData) => {
            "use server";
            await setVendorShareConsent(id, formData.get("consent") === "on");
            await markDeliverySeen(id);
            redirect(`/mariage/${id}/galerie`);
          }}
        >
          <label>
            <input type="checkbox" name="consent" defaultChecked={false} /> J&apos;autorise l&apos;envoi de photos de notre mariage à nos prestataires
          </label>
          <p>Ce choix est facultatif et modifiable à tout moment dans vos réglages.</p>
          <button
            type="submit"
            style={{
              marginTop: 18,
              background: "#6b7f62",
              color: "#fff",
              border: 0,
              borderRadius: 999,
              padding: "14px 26px",
              fontSize: 16,
            }}
          >
            Continuer vers ma galerie
          </button>
        </form>
        {state.vendorShareConsent ? <p>Un accord est déjà enregistré.</p> : null}
      </div>
    </div>
  );
}
