import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { loadGalleryState } from "@/server/gallery-state";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Livraisons" };

export default async function DeliveriesPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor") redirect("/espace");
  const weddings = (await listMyWeddings(session.userId)).filter((wedding) => !wedding.is_demo);
  const rows = await Promise.all(
    weddings.map(async (wedding) => ({ wedding, state: await loadGalleryState(wedding.id) })),
  );
  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <h1>Livraisons</h1>
      <p className="mk-muted" style={{ marginTop: "0.8rem" }}>
        Suivi simplifié : tri, retouche, livré. L&apos;envoi aux prestataires reste bloqué sans l&apos;accord des mariés.
      </p>
      <ul style={{ listStyle: "none", padding: 0, marginTop: "1.4rem" }}>
        {rows.map(({ wedding, state }) => (
          <li key={wedding.id}>
            <Link href={`/mariage/${wedding.id}/galerie`} className="mk-line">
              <span style={{ flex: 1 }}>
                {weddingTitle(wedding.partner_one_name, wedding.partner_two_name)}
                <small className="mk-muted" style={{ display: "block" }}>
                  {formatLongDate(wedding.wedding_date)} · {state.vendorShareConsent ? "Accord prestataires donné" : "En attente de l'accord des mariés"}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {weddings.length === 0 ? <p>Aucune livraison pour l&apos;instant.</p> : null}
      <MkLegal>
        Droit à l&apos;image du couple, des invités et des enfants. Galerie conservée 12 mois, rappel 30 jours avant.
        Ventes et rétractation 14 jours. RGPD.
      </MkLegal>
    </div>
  );
}
