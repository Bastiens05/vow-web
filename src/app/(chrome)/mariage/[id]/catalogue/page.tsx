import { redirect } from "next/navigation";
import { CatalogForm } from "@/components/wedding/catalog-form";
import { formatEuros } from "@/lib/domain/money";
import { quoteLineKindLabel } from "@/lib/domain/quote-lines";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export default async function CatalogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (space.actingAsCouple || space.role === "couple" || !space.session.vendor) redirect(`/mariage/${id}`);
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("quote_catalog_items")
    .select("id, title, description, unit_price_cents, kind")
    .eq("vendor_id", space.session.vendor.id)
    .order("title");
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <h2 className="text-3xl font-semibold tracking-tight">Catalogue de prestations</h2>
      <ul className="grid gap-2 text-sm">
        {(items ?? []).map((item) => (
          <li key={item.id} className="rounded-2xl border border-line bg-paper p-4">
            <strong>{item.title}</strong> · {quoteLineKindLabel(item.kind)} · {formatEuros(item.unit_price_cents)}
            {item.description ? <p className="mt-1 text-muted">{item.description}</p> : null}
          </li>
        ))}
      </ul>
      <CatalogForm />
    </div>
  );
}
