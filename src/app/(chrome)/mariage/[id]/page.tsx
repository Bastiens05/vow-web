import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorWeddingOverview } from "@/components/wedding/vendor-wedding-overview";
import { loadWeddingOverview } from "@/server/vendor-desk";
import { tradeFromVendor } from "@/trades";

export const metadata: Metadata = { title: "Mariage" };

export default async function WeddingOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reco?: string }>;
}) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  if (space.role === "couple" || space.actingAsCouple) {
    const pendingQuotes = ((await supabase.from("quotes").select("id").eq("wedding_id", id).eq("status", "sent")).data ?? []).length;
    return (
      <CoupleHomeScreen
        weddingId={id}
        partnerOne={space.wedding.partner_one_name}
        partnerTwo={space.wedding.partner_two_name}
        weddingDate={space.wedding.wedding_date}
        venueName={space.wedding.venue_name}
        pendingQuotes={pendingQuotes}
      />
    );
  }
  const trade = tradeFromVendor(space.session.vendor);
  const overview = await loadWeddingOverview({
    weddingId: id,
    vendorId: space.session.vendor?.id ?? null,
    userId: space.session.userId,
    partnerOne: space.wedding.partner_one_name,
    partnerTwo: space.wedding.partner_two_name,
    venueName: space.wedding.venue_name,
    category: space.session.vendor?.category ?? null,
  });
  return (
    <VendorWeddingOverview
      weddingId={id}
      overview={overview}
      publicationLabel={trade.labels.publicationAuth}
      showPublication={trade.wedding.showPublicationAuth}
    />
  );
}
