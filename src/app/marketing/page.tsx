import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MkBack, MkLegal } from "@/components/studio/mk-back";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Marketing" };

export default async function MarketingPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const supabase = await createClient();
  const { data: leads } = await supabase.from("leads").select("id, status, created_at").eq("vendor_id", session.vendor.id);
  const { data: reviews } = await supabase.from("reviews").select("id, rating, body, status, created_at").eq("vendor_id", session.vendor.id);
  return (
    <div className="mk-page">
      <MkBack href="/espace" label="Accueil" />
      <h1>Marketing</h1>
      <p className="mk-hero-num" style={{ marginTop: "1.4rem" }}>
        {(leads ?? []).length}
      </p>
      <p>demandes</p>
      <div className="mk-tabs">
        <span className="on">Demandes</span>
        <span>Publications</span>
        <Link href="/avis">Avis</Link>
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(leads ?? []).map((lead) => (
          <li key={lead.id} className="mk-line">
            Demande · {lead.status}
          </li>
        ))}
      </ul>
      {(leads ?? []).length === 0 ? <p className="mk-muted">Aucune demande pour l&apos;instant.</p> : null}
      <section style={{ marginTop: "1.4rem" }}>
        <h2 style={{ fontWeight: 300 }}>Publications</h2>
        <p className="mk-muted">
          Une publication de vrai mariage n&apos;est proposée qu&apos;avec l&apos;accord écrit des mariés. Instagram reste
          marqué bientôt. Rien n&apos;est publié sans votre validation.
        </p>
        <button className="mk-btn-outline" type="button" disabled>
          Instagram · bientôt
        </button>
      </section>
      <section style={{ marginTop: "1.4rem" }}>
        <h2 style={{ fontWeight: 300 }}>Avis</h2>
        {(reviews ?? []).map((review) => (
          <p key={review.id} className="mk-line">
            {review.rating}/5 · {review.body}
          </p>
        ))}
      </section>
      <MkLegal>
        Aucun message commercial sans accord préalable, case non cochée. Droit à l&apos;image distinct. Avis datés, sans
        contrepartie. Démarchage téléphonique non proposé.
      </MkLegal>
    </div>
  );
}
