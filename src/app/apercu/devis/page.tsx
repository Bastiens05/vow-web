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
  redirect("/dossiers?nouveau=1");
}
