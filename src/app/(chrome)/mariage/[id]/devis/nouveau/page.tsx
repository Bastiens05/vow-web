import { redirect } from "next/navigation";
import { QuoteEditor } from "@/components/wedding/quote-editor";
import { vatMentionForRegime } from "@/lib/domain/quote-lines";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { loadDocumentSettings } from "@/server/document-settings";

export default async function NewQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple || space.role === "couple") redirect(`/mariage/${id}/documents`);
  const supabase = await createClient();
  const { data: catalog } = space.session.vendor
    ? await supabase.from("quote_catalog_items").select("id, title, description, unit_price_cents, default_quantity, kind").eq("vendor_id", space.session.vendor.id)
    : { data: [] };
  const settings = space.session.vendor ? await loadDocumentSettings(space.session.vendor.id) : null;
  const vatMention = settings
    ? vatMentionForRegime({ vatExempt: settings.vatFranchise, vatRate: settings.vatFranchise ? 0 : 20, mention: settings.vatMention })
    : undefined;
  return (
    <div className="mx-auto w-full max-w-3xl">
      <QuoteEditor weddingId={id} quoteId={null} catalog={catalog ?? []} vatMention={vatMention} />
    </div>
  );
}
