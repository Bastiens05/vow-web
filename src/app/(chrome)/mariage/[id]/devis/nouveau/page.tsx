import { redirect } from "next/navigation";
import { QuoteEditor } from "@/components/wedding/quote-editor";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export default async function NewQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple || space.role === "couple") redirect(`/mariage/${id}/documents`);
  const supabase = await createClient();
  const { data: catalog } = space.session.vendor
    ? await supabase.from("quote_catalog_items").select("id, title, description, unit_price_cents, default_quantity, kind").eq("vendor_id", space.session.vendor.id)
    : { data: [] };
  return (
    <div className="mx-auto w-full max-w-3xl">
      <QuoteEditor weddingId={id} quoteId={null} catalog={catalog ?? []} />
    </div>
  );
}
