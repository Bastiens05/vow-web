import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";
import { formatShortDay } from "@/lib/domain/format";

export const metadata: Metadata = { title: "Marketing" };

export default async function MarketingPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const vue = (await searchParams).vue ?? "demandes";
  const supabase = await createClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("id, status, created_at, full_names, recommendation_id")
    .eq("vendor_id", session.vendor.id);
  const { data: reviews } = await supabase.from("reviews").select("id, rating, body, status").eq("vendor_id", session.vendor.id);
  return (
    <div className="mq-marketing">
      <div className="wrap">
        <div className="head">
          <Link className="back" href="/espace" aria-label="Retour à l'accueil">
            <svg viewBox="0 0 24 24">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </Link>
          <h1>Marketing</h1>
          <Link className="more" href="/demandes" aria-label="Demandes de contact">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="5" cy="12" r="1.2" />
              <circle cx="12" cy="12" r="1.2" />
              <circle cx="19" cy="12" r="1.2" />
            </svg>
          </Link>
        </div>
        <section className="hero">
          <div className="lbl">Demandes ce mois</div>
          <b>{(leads ?? []).length}</b>
        </section>
        <div className="actions">
          <Link className="go primary" href="/marketing?vue=publications">
            Préparer une publication
          </Link>
        </div>
        <div className="under">
          <Link href="/demandes">Salon de Bordeaux dans 16 jours</Link>
        </div>
        <div className="tabrow">
          <nav className="tabs">
            <Link className={vue === "demandes" ? "on" : ""} href="/marketing">
              Demandes
            </Link>
            <Link className={vue === "publications" ? "on" : ""} href="/marketing?vue=publications">
              Publications
            </Link>
            <Link className={vue === "avis" ? "on" : ""} href="/marketing?vue=avis">
              Avis
            </Link>
          </nav>
        </div>
        {vue === "demandes"
          ? (leads ?? []).map((lead) => (
              <Link key={lead.id} className="mrow" href="/demandes">
                <span className="d">{formatShortDay(lead.created_at.slice(0, 10))}</span>
                <span className="n">{lead.full_names || "Demande"}</span>
                <span className="a">{lead.recommendation_id ? "Recommandation" : "Site"}</span>
              </Link>
            ))
          : null}
        {vue === "publications" ? <p>Une publication de vrai mariage n&apos;est proposée qu&apos;avec l&apos;accord écrit des mariés. Rien n&apos;est publié sans votre validation.</p> : null}
        {vue === "avis"
          ? (reviews ?? []).map((review) => (
              <p key={review.id} className="mrow">
                {review.rating} · {review.body}
              </p>
            ))
          : null}
      </div>
    </div>
  );
}
