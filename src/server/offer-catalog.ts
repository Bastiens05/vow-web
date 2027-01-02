import { defaultOfferOptions, isOfferOption, optionDescription, optionDetail } from "@/lib/domain/offer-options";
import { createClient } from "@/lib/supabase/server";

export type CatalogOffer = {
  id: string;
  title: string;
  description: string;
  priceCents: number | null;
};

async function optionsInitialized(vendorId: string): Promise<boolean> {
  const supabase = await createClient();
  const state = await supabase
    .from("vendor_offer_options_state" as never)
    .select("vendor_id")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  return !state.error && Boolean(state.data);
}

async function markOptionsInitialized(vendorId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from("vendor_offer_options_state" as never).upsert({ vendor_id: vendorId } as never, { onConflict: "vendor_id" });
}

export async function loadVendorCatalog(vendorId: string): Promise<{ formulas: CatalogOffer[]; options: CatalogOffer[] }> {
  const supabase = await createClient();
  const dedicated = await supabase
    .from("vendor_offer_options" as never)
    .select("id, title, description, price_cents, sort_order")
    .eq("vendor_id", vendorId)
    .order("sort_order");
  const { data: offers } = await supabase
    .from("vendor_offers")
    .select("id, title, description, price_cents")
    .eq("vendor_id", vendorId)
    .order("sort_order");
  const formulas = (offers ?? [])
    .filter((offer) => !isOfferOption(offer))
    .map((offer) => ({
      id: offer.id,
      title: offer.title,
      description: offer.description,
      priceCents: offer.price_cents,
    }));
  if (!dedicated.error) {
    const rows = (dedicated.data ?? []) as { id: string; title: string; description: string; price_cents: number }[];
    if (rows.length > 0 || (await optionsInitialized(vendorId))) {
      return {
        formulas,
        options: rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          priceCents: row.price_cents,
        })),
      };
    }
  }
  const stored = (offers ?? []).filter((offer) => isOfferOption(offer));
  const { data: vendor } = await supabase.from("vendor_profiles").select("category").eq("id", vendorId).maybeSingle();
  const presets = defaultOfferOptions(vendor?.category ?? null);
  const options =
    stored.length > 0
      ? stored.map((offer) => ({
          id: offer.id,
          title: offer.title,
          description: optionDetail(offer.description),
          priceCents: offer.price_cents,
        }))
      : presets.map((option, index) => ({
          id: `default-${index}`,
          title: option.title,
          description: option.description,
          priceCents: option.priceCents,
        }));
  return { formulas, options };
}

export async function replaceOfferOptions(
  vendorId: string,
  options: { title: string; description: string; priceCents: number }[],
): Promise<string | null> {
  const supabase = await createClient();
  const dedicated = await supabase.from("vendor_offer_options" as never).select("id").eq("vendor_id", vendorId).limit(1);
  if (!dedicated.error) {
    await supabase.from("vendor_offer_options" as never).delete().eq("vendor_id", vendorId);
    if (options.length > 0) {
      const { error } = await supabase.from("vendor_offer_options" as never).insert(
        options.map((option, index) => ({
          vendor_id: vendorId,
          title: option.title,
          description: option.description,
          price_cents: option.priceCents,
          sort_order: index,
        })) as never,
      );
      if (error) return error.message;
    }
    await markOptionsInitialized(vendorId);
    return null;
  }
  const { data: existing } = await supabase.from("vendor_offers").select("id, description").eq("vendor_id", vendorId);
  const optionIds = (existing ?? []).filter((offer) => isOfferOption(offer)).map((offer) => offer.id);
  if (optionIds.length) await supabase.from("vendor_offers").delete().in("id", optionIds).eq("vendor_id", vendorId);
  if (options.length === 0) return null;
  const { error } = await supabase.from("vendor_offers").insert(
    options.map((option, index) => ({
      vendor_id: vendorId,
      title: option.title,
      description: optionDescription(option.description),
      price_cents: option.priceCents,
      sort_order: 1000 + index,
    })),
  );
  return error?.message ?? null;
}
