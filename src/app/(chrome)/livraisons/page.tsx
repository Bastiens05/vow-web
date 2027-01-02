import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deliverySteps } from "@/lib/domain/delivery";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { loadGalleryState } from "@/server/gallery-state";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { createClient } from "@/lib/supabase/server";
import { tradeFromVendor } from "@/trades";

export const metadata: Metadata = { title: "Livraisons" };

export default async function DeliveriesPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const trade = tradeFromVendor(session.vendor);
  if (!trade.delivery.photoBoard) {
    return <GenericDeliveryBoard sessionVendorId={session.vendor?.id ?? null} category={session.vendor?.category ?? null} tradeHeading={trade.delivery.heading} />;
  }
  const vueParam = (await searchParams).vue;
  const vue = vueParam === "livrees" || vueParam === "boutique" ? vueParam : "encours";
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const rows = await Promise.all(weddings.map(async (wedding) => ({ wedding, state: await loadGalleryState(wedding.id) })));
  const open = rows.filter((row) => !row.state.batApprovedAt);
  const done = rows.filter((row) => row.state.batApprovedAt);
  const shown = vue === "livrees" ? done : open;
  const today = new Date().toISOString().slice(0, 10);
  function stageOf(state: (typeof rows)[number]["state"], delivered: boolean) {
    if (delivered) return "Livré";
    if (state.proofs.length > 0) return "Retouche";
    if (state.selections.some((selection) => selection.fileIds.length > 0)) return "Tri";
    return "Sélection";
  }
  function countdown(weddingDate: string | null) {
    if (!weddingDate) return "Date à fixer";
    const days = Math.round((Date.parse(`${weddingDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
    if (days > 0) return `J-${days}`;
    if (days === 0) return "Jour J";
    return `J+${Math.abs(days)}`;
  }

  return (
    <div className="mq-livraisons">
      <div className="wrap" id="vendor">
        <div className="head">
          <Link className="back" href="/espace" aria-label="Retour à l'accueil">
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </Link>
          <h1>Livraisons</h1>
          <Link className="more" href="/reglages?v=produits" aria-label="Plus">
            <svg viewBox="0 0 24 24">
              <circle cx="5" cy="12" r="1.2" />
              <circle cx="12" cy="12" r="1.2" />
              <circle cx="19" cy="12" r="1.2" />
            </svg>
          </Link>
        </div>
        <section className="hero">
          <div className="lbl">{vue === "livrees" ? "Livraisons terminées" : "Livraisons en cours"}</div>
          <b>{vue === "boutique" ? 0 : shown.length}</b>
        </section>
        <div className="actions">
          <Link className="go primary" href={shown[0] ? `/mariage/${shown[0].wedding.id}/galerie` : "/livraisons"}>
            Préparer la livraison
          </Link>
        </div>
        {shown[0] && (shown[0].state.proofs.length > 0 || shown[0].state.selections.some((selection) => selection.fileIds.length > 0)) ? (
          <div className="under">
            <Link href={`/mariage/${shown[0].wedding.id}/galerie`}>
              Aperçu de {weddingTitle(shown[0].wedding.partner_one_name, shown[0].wedding.partner_two_name)} prêt
            </Link>
          </div>
        ) : shown[0] ? (
          <div className="under">
            <Link href={`/mariage/${shown[0].wedding.id}/galerie`}>
              Préparer la galerie de {weddingTitle(shown[0].wedding.partner_one_name, shown[0].wedding.partner_two_name)}
            </Link>
          </div>
        ) : null}
        <div className="tabrow">
          <nav className="tabs" aria-label="Livraisons">
            <Link className={vue === "encours" ? "on" : ""} href="/livraisons">
              En cours
            </Link>
            <Link className={vue === "livrees" ? "on" : ""} href="/livraisons?vue=livrees">
              Livrées
            </Link>
            <Link className={vue === "boutique" ? "on" : ""} href="/livraisons?vue=boutique">
              Boutique
            </Link>
          </nav>
        </div>
        {vue === "boutique" ? <p>Boutique : aucune vente n&apos;est ouverte.</p> : null}
        {vue !== "boutique"
          ? shown.map(({ wedding, state }) => (
              <Link key={wedding.id} className="lrow" href={`/mariage/${wedding.id}/galerie`}>
                <span>
                  {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                  <span className="when">{formatLongDate(wedding.wedding_date)}</span>
                </span>
                <span className="stage">{stageOf(state, Boolean(state.batApprovedAt))}</span>
                <span className="count">{countdown(wedding.wedding_date)}</span>
              </Link>
            ))
          : null}
        <footer className="legal" style={{ marginTop: 36, textAlign: "center", color: "#5f6e65", fontSize: 13 }}>
          <p>Droit à l&apos;image : accord du couple, des invités et des parents</p>
          <p>Galerie conservée 12 mois · Ventes et rétractation 14 jours · RGPD</p>
        </footer>
      </div>
    </div>
  );
}

async function GenericDeliveryBoard({
  sessionVendorId,
  category,
  tradeHeading,
}: {
  sessionVendorId: string | null;
  category: string | null;
  tradeHeading: string;
}) {
  const session = await requireSession();
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const supabase = await createClient();
  const { data: tracks } = sessionVendorId
    ? await supabase.from("delivery_tracks").select("wedding_id, step_index, promised_on").eq("vendor_id", sessionVendorId)
    : { data: [] };
  const byWedding = new Map((tracks ?? []).map((row) => [row.wedding_id, row]));
  const steps = deliverySteps(category && category !== "photographer" ? (category as never) : null);
  const trade = tradeFromVendor({ category });

  return (
    <div className="mq-livraisons">
      <div className="wrap" id="vendor">
        <div className="head">
          <Link className="back" href="/espace" aria-label="Retour à l'accueil">
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </Link>
          <h1>{tradeHeading}</h1>
        </div>
        <section className="hero">
          <div className="lbl">Prestations en cours</div>
          <b>{weddings.length}</b>
        </section>
        {weddings.map((wedding) => {
          const track = byWedding.get(wedding.id);
          const stage = steps[Math.min(track?.step_index ?? 0, steps.length - 1)] ?? steps[0];
          return (
            <Link key={wedding.id} className="lrow" href={`/mariage/${wedding.id}/pratique`}>
              <span>
                {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                <span className="when">{formatLongDate(wedding.wedding_date)}</span>
              </span>
              <span className="stage">{stage}</span>
            </Link>
          );
        })}
        <footer className="legal" style={{ marginTop: 36, textAlign: "center", color: "#5f6e65", fontSize: 13 }}>
          <p>{trade.delivery.footerPrimary}</p>
          <p>{trade.delivery.footerSecondary}</p>
        </footer>
      </div>
    </div>
  );
}
