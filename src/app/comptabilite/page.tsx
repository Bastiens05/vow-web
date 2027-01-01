import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MqBack } from "@/components/studio/mq-back";
import { formatEuros } from "@/lib/domain/money";
import { urssafContribution, isUrssafNature } from "@/lib/domain/urssaf";
import { createClient } from "@/lib/supabase/server";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Comptabilité" };

export default async function ComptabilitePage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const vue = (await searchParams).vue ?? "encaissements";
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
    <div className="mq-compta">
      <div className="wrap">
        <header className="top">
          <MqBack href="/espace" label="Comptabilité" />
          <Link href="/comptabilite?vue=declarations" aria-label="Plus">
            …
          </Link>
        </header>
        <section className="hero">
          <div className="lbl">Ce que vous pouvez dépenser</div>
          <b>{formatEuros(spendable)}</b>
          <div className="disclaimer">Estimation indicative, ne remplace pas un conseil comptable.</div>
        </section>
        <div className="actions" style={{ textAlign: "center" }}>
          <Link className="go primary declare" href="/comptabilite?vue=declarations">
            Déclarer · {formatEuros(Math.round(urssaf.contributionEuros * 100))}
          </Link>
        </div>
        <div className="tabrow">
          <nav className="tabs">
            <Link className={vue === "encaissements" ? "on" : ""} href="/comptabilite">
              Encaissements
            </Link>
            <Link className={vue === "depenses" ? "on" : ""} href="/comptabilite?vue=depenses">
              Dépenses
            </Link>
            <Link className={vue === "declarations" ? "on" : ""} href="/comptabilite?vue=declarations">
              Déclarations
            </Link>
          </nav>
        </div>
        {vue === "declarations" ? (
          <p>
            Montant encaissé : {formatEuros(collected)}. Cotisations estimées : {formatEuros(Math.round(urssaf.contributionEuros * 100))}. Rien
            n&apos;est transmis à l&apos;URSSAF.
          </p>
        ) : vue === "depenses" ? (
          <p>Aucune dépense enregistrée.</p>
        ) : (
          <ul>
            {(payments ?? []).map((payment) => (
              <li key={`${payment.wedding_id}-${payment.paid_on}-${payment.amount_cents}`} className="row">
                <span>{payment.paid_on}</span>
                <span className="grow">Encaissement</span>
                <span>{formatEuros(payment.amount_cents)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
