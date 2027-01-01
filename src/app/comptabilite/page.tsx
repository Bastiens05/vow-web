import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatEuros } from "@/lib/domain/money";
import { formatShortDay, todayIso, weddingTitle } from "@/lib/domain/format";
import { urssafContribution, isUrssafNature } from "@/lib/domain/urssaf";
import { vatThresholdView } from "@/lib/domain/vat-threshold";
import { createClient } from "@/lib/supabase/server";
import { loadActivityProfile } from "@/server/activity-profile";
import { requireSession } from "@/server/session";
import { PennylaneImportForm } from "@/components/finance/pennylane-import-form";
import { loadPennylaneArchive } from "@/server/pennylane-archive";

export const metadata: Metadata = { title: "Comptabilité" };

function eurosLabel(value: number): string {
  return `${Math.round(value).toLocaleString("fr-FR")} €`;
}

function gaugeWidth(value: number, ceiling: number): string {
  if (ceiling <= 0) return "0%";
  return `${Math.min(100, Math.max(0, (value / ceiling) * 100)).toFixed(1)}%`;
}

export default async function ComptabilitePage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const vue = (await searchParams).vue ?? "encaissements";
  const supabase = await createClient();
  const [profile, paymentsResult] = await Promise.all([
    loadActivityProfile(session.vendor.id),
    supabase
      .from("invoice_payments")
      .select("amount_cents, paid_on, wedding_id")
      .eq("vendor_id", session.vendor.id)
      .order("paid_on", { ascending: false }),
  ]);
  const payments = paymentsResult.data;
  const { laterFeatureEnabled } = await import("@/lib/domain/release-flags");
  const pennylane = laterFeatureEnabled("pennylane") ? await loadPennylaneArchive(session.vendor.id) : [];
  const showPennylane = laterFeatureEnabled("pennylane");
  const weddingIds = [...new Set((payments ?? []).map((row) => row.wedding_id))];
  const { data: weddings } = weddingIds.length
    ? await supabase.from("weddings").select("id, partner_one_name, partner_two_name").in("id", weddingIds)
    : { data: [] };
  const titles = new Map((weddings ?? []).map((row) => [row.id, weddingTitle(row.partner_one_name, row.partner_two_name)]));
  const collected = (payments ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const year = todayIso().slice(0, 4);
  const previousYear = String(Number(year) - 1);
  const previousYearEuros =
    (payments ?? []).filter((row) => row.paid_on.startsWith(previousYear)).reduce((sum, row) => sum + row.amount_cents, 0) / 100;
  const currentYearEuros =
    (payments ?? []).filter((row) => row.paid_on.startsWith(year)).reduce((sum, row) => sum + row.amount_cents, 0) / 100;
  const vat = vatThresholdView({
    previousYearEuros,
    currentYearEuros,
    createdAt: session.vendor.created_at,
    today: todayIso(),
  });
  const nature = profile && isUrssafNature(profile.urssafNature) ? profile.urssafNature : "liberal";
  const urssaf = urssafContribution(collected / 100, nature);
  const spendable = Math.max(0, collected - Math.round(urssaf.contributionEuros * 100));
  const detailOpen = vue === "detail" || vue === "seuils";
  const listVue = detailOpen ? "encaissements" : vue;
  return (
    <div className="mq-compta">
      <div className="wrap">
        <header className="head">
          <Link className="back" href="/espace" aria-label="Retour à l’accueil">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </Link>
          <h1>Comptabilité</h1>
          <Link className="more" href="/comptabilite?vue=declarations" aria-label="Plus">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="5" cy="12" r="1.2" />
              <circle cx="12" cy="12" r="1.2" />
              <circle cx="19" cy="12" r="1.2" />
            </svg>
          </Link>
        </header>
        <section className="hero">
          <div className="lbl">Ce que vous pouvez dépenser</div>
          <b>{eurosLabel(spendable / 100)}</b>
          <div className="disclaimer">Estimation indicative, ne remplace pas un conseil comptable.</div>
        </section>
        <div className="actions" style={{ textAlign: "center" }}>
          <Link className="go primary declare" href="/comptabilite?vue=declarations">
            Déclarer · {eurosLabel(urssaf.contributionEuros)}
          </Link>
        </div>
        <div className="under">
          <span>{vat.percent} % du seuil de TVA</span>
          <Link href="/comptabilite?vue=detail">Détail</Link>
        </div>
        {vat.warn ? (
          <p className="disclaimer" style={{ textAlign: "center" }}>
            Vous approchez d&apos;un seuil de TVA. Ceci est une information : aucun régime n&apos;est modifié automatiquement.
          </p>
        ) : null}
        <div className="tabrow">
          <nav className="tabs">
            <Link className={listVue === "encaissements" ? "on" : ""} href="/comptabilite">
              Encaissements
            </Link>
            <Link className={listVue === "depenses" ? "on" : ""} href="/comptabilite?vue=depenses">
              Dépenses
            </Link>
            <Link className={listVue === "declarations" ? "on" : ""} href="/comptabilite?vue=declarations">
              Déclarations
            </Link>
          </nav>
        </div>
        {showPennylane ? <PennylaneImportForm /> : null}
        {showPennylane && pennylane.length > 0 ? (
          <ul>
            {pennylane.slice(0, 30).map((row) => (
              <li key={`${row.kind}-${row.numberLabel}`} className="row">
                <span className="d">{row.issuedOn || "—"}</span>
                <span className="grow">
                  {row.numberLabel} · {row.client || "Client"} · lecture seule
                </span>
                <span className="a">{(row.amountCents / 100).toLocaleString("fr-FR")} €</span>
              </li>
            ))}
          </ul>
        ) : null}
        {listVue === "declarations" ? (
          <p>
            Montant encaissé : {formatEuros(collected)}. Cotisations estimées : {formatEuros(Math.round(urssaf.contributionEuros * 100))}. Rien
            n&apos;est transmis à l&apos;URSSAF.
          </p>
        ) : listVue === "depenses" ? (
          <p>Aucune dépense enregistrée.</p>
        ) : (
          <ul>
            {(payments ?? []).map((payment) => (
              <li key={`${payment.wedding_id}-${payment.paid_on}-${payment.amount_cents}`} className="row">
                <span className="d">{formatShortDay(payment.paid_on)}</span>
                <span className="grow">{titles.get(payment.wedding_id) ?? "Encaissement"}</span>
                <span className="a">{eurosLabel(payment.amount_cents / 100)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {detailOpen ? (
        <>
          <Link className="dim" href="/comptabilite" aria-label="Fermer le détail" />
          <aside className="panel">
            <div className="p-top">
              <span>{vue === "seuils" ? "Plafonds" : "Détail"}</span>
              <Link className="x" href="/comptabilite" aria-label="Fermer">
                ×
              </Link>
            </div>
            {vue === "seuils" ? (
              <>
                <div className="ptitle">{year}</div>
                <div className="kv">
                  <div>
                    <span>Encaissé l&apos;année précédente</span>
                    <span>{eurosLabel(vat.previousYearEuros)}</span>
                  </div>
                  <div>
                    <span>Encaissé cette année</span>
                    <span>{eurosLabel(vat.currentYearEuros)}</span>
                  </div>
                </div>
                <div className="sec">Micro-entreprise</div>
                <div className="kv">
                  <div>
                    <span>Services et libéral</span>
                    <span>{eurosLabel(vat.microCeilingEuros)}</span>
                  </div>
                </div>
                <div className="sec">Franchise de TVA</div>
                <div className="kv">
                  <div>
                    <span>Seuil de base, année précédente</span>
                    <span>{eurosLabel(vat.thresholdEuros)}</span>
                  </div>
                  <div>
                    <span>Tolérance de l&apos;année en cours</span>
                    <span>{eurosLabel(vat.toleranceEuros)}</span>
                  </div>
                </div>
                <p className="note">
                  Au-delà de {eurosLabel(vat.thresholdEuros)} l&apos;année précédente, la TVA s&apos;applique au 1er janvier suivant. Au-delà de{" "}
                  {eurosLabel(vat.toleranceEuros)} dans l&apos;année, elle s&apos;applique dès le jour du dépassement.
                  {vat.creationYear ? " L&apos;année de création, la tolérance est calculée au prorata." : ""} Ces montants restent une
                  information. Aucun régime de TVA n&apos;est modifié automatiquement.
                </p>
              </>
            ) : (
              <>
                <div className="ptitle">{eurosLabel(spendable / 100)}</div>
                <div className="kv">
                  <div>
                    <span>Encaissé en {vat.creationYear ? year : previousYear}</span>
                    <span>{eurosLabel(vat.basisEuros)}</span>
                  </div>
                  <div>
                    <span>URSSAF à prévoir · {(urssaf.rate * 100).toLocaleString("fr-FR")} %</span>
                    <span>− {eurosLabel(urssaf.contributionEuros)}</span>
                  </div>
                </div>
                <section className="gauges">
                  <div className="g">
                    <div className="gh">
                      <span>Plafond micro</span>
                      <span>
                        {eurosLabel(currentYearEuros)} / {eurosLabel(vat.microCeilingEuros)}
                      </span>
                    </div>
                    <div className="track">
                      <div className="f" style={{ width: gaugeWidth(currentYearEuros, vat.microCeilingEuros) }} />
                    </div>
                  </div>
                  <div className="g">
                    <div className="gh">
                      <span>Seuil de TVA</span>
                      <span>
                        {eurosLabel(vat.basisEuros)} / {eurosLabel(vat.thresholdEuros)}
                      </span>
                    </div>
                    <div className="track">
                      <div className="f" style={{ width: gaugeWidth(vat.basisEuros, vat.thresholdEuros) }} />
                    </div>
                  </div>
                  <div className="g">
                    <div className="gh">
                      <span>Tolérance {year}</span>
                      <span>
                        {eurosLabel(vat.currentYearEuros)} / {eurosLabel(vat.toleranceEuros)}
                      </span>
                    </div>
                    <div className="track">
                      <div className="f" style={{ width: gaugeWidth(vat.currentYearEuros, vat.toleranceEuros) }} />
                    </div>
                    {vat.creationYear ? <div className="gp">Proratisée depuis la création de l&apos;activité</div> : null}
                  </div>
                </section>
                <p className="note">
                  Le pourcentage affiché est la part du seuil de {eurosLabel(vat.thresholdEuros)}. Information seulement : aucun régime
                  n&apos;est modifié automatiquement.
                </p>
                <Link className="more-info" href="/comptabilite?vue=seuils">
                  Tous les seuils
                </Link>
              </>
            )}
          </aside>
        </>
      ) : null}
    </div>
  );
}
