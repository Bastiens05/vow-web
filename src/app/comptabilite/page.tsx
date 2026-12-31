import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { formatEuros } from "@/lib/domain/money";
import { urssafContribution, isUrssafNature } from "@/lib/domain/urssaf";
import { createClient } from "@/lib/supabase/server";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptabilité" };

export default async function ComptabilitePage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const supabase = await createClient();
  const profile = await loadActivityProfile(session.vendor.id);
  const { data: payments } = await supabase
    .from("invoice_payments")
    .select("amount_cents, paid_on, wedding_id")
    .eq("vendor_id", session.vendor.id)
    .order("paid_on", { ascending: false });
  const collected = (payments ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const nature = profile && isUrssafNature(profile.urssafNature) ? profile.urssafNature : "liberal";
  const urssaf = urssafContribution(collected / 100, nature);
  const spendable = Math.max(0, collected - Math.round(urssaf.contributionEuros * 100));
  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <h1>Comptabilité</h1>
      <p className="mk-muted" style={{ marginTop: "1.4rem" }}>
        Ce que vous pouvez dépenser
      </p>
      <p className="mk-hero-num">{formatEuros(spendable)}</p>
      <p className="mk-muted">Estimation indicative, ne remplace pas un conseil comptable.</p>
      <p style={{ marginTop: "1.2rem" }}>
        <Link href="/comptabilite#declarations" className="mk-btn">
          Déclarer · {formatEuros(Math.round(urssaf.contributionEuros * 100))}
        </Link>
      </p>
      <div className="mk-tabs">
        <span className="on">Encaissements</span>
        <span>Dépenses</span>
        <span>Déclarations</span>
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(payments ?? []).map((payment) => (
          <li key={`${payment.wedding_id}-${payment.paid_on}-${payment.amount_cents}`} className="mk-line">
            <span className="mk-muted">{payment.paid_on}</span>
            <span style={{ flex: 1 }}>Encaissement</span>
            <span>{formatEuros(payment.amount_cents)}</span>
          </li>
        ))}
      </ul>
      {(payments ?? []).length === 0 ? <p className="mk-muted">Aucun encaissement enregistré.</p> : null}
      <section id="declarations" style={{ marginTop: "1.6rem" }}>
        <h2 style={{ fontWeight: 300 }}>Déclarations</h2>
        <p>
          Montant encaissé : {formatEuros(collected)}. Cotisations estimées :{" "}
          {formatEuros(Math.round(urssaf.contributionEuros * 100))}. Rien n&apos;est transmis à l&apos;URSSAF.
        </p>
        <p className="mk-muted">Aucun statut n&apos;impose un expert-comptable. Il est surtout utile au réel et en société.</p>
      </section>
      <MkLegal>Livre des recettes, conservation 10 ans, franchise de TVA selon votre profil. Préparation uniquement.</MkLegal>
    </div>
  );
}
