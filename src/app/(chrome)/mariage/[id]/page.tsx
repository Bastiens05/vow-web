import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { countUnreadAlerts, getWeddingSpace } from "@/server/data";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorWeddingOverview } from "@/components/wedding/vendor-wedding-overview";
import { loadWeddingOverview } from "@/server/vendor-desk";
import { weddingFollowupLog } from "@/server/followups";
import { FOLLOWUP_LABELS } from "@/lib/domain/followups";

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
        unread={await countUnreadAlerts(space.session.userId)}
      />
    );
  }
  const overview = await loadWeddingOverview({
    weddingId: id,
    vendorId: space.session.vendor?.id ?? null,
    userId: space.session.userId,
    partnerOne: space.wedding.partner_one_name,
    partnerTwo: space.wedding.partner_two_name,
    venueName: space.wedding.venue_name,
  });
  const followups = await weddingFollowupLog(id);
  return (
    <>
      <VendorWeddingOverview weddingId={id} overview={overview} />
      <section className="mqv-block" style={{ marginTop: "1.5rem" }}>
        <h2>Journal des relances</h2>
        {followups.length === 0 ? (
          <p className="mqv-pay-note">Aucune relance automatique n&apos;a encore été mise en file.</p>
        ) : (
          <ul className="mqv-check">
            {followups.map((item) => (
              <li key={item.id}>
                <i aria-hidden="true" />
                <span>
                  {FOLLOWUP_LABELS[item.kind] ?? item.kind} · {item.subject} · {new Date(item.created_at).toLocaleString("fr-FR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
