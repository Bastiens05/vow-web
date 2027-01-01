import { requireSession } from "@/server/session";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function QuotePreviewPage() {
  const session = await requireSession();
  if (!session.vendor) redirect("/espace");
  const supabase = await createClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("id")
    .eq("vendor_id", session.vendor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (quote?.id) redirect(`/api/quotes/${quote.id}/pdf`);
  return (
    <div className="mx-auto max-w-2xl px-5 py-10" style={{ background: "#f5f1e8", color: "#1f2a22" }}>
      <h1>Aperçu du devis</h1>
      <p>Aucun devis n&apos;est encore enregistré. Voici la présentation type d&apos;un devis Ringlink.</p>
      <article style={{ border: "1px solid #6b7f62", padding: 24, marginTop: 24 }}>
        <p>Devis D-2027-001</p>
        <p>Prestation photo · 2 400 €</p>
        <p>TVA non applicable, art. L.233-3 du CIBS</p>
      </article>
    </div>
  );
}
