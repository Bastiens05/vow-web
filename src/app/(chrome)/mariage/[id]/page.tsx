import type { Metadata } from "next";
import { isVendorCategory } from "@/lib/domain/categories";
import { tradeLabel } from "@/components/wedding/wedding-team-contacts";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorWeddingHomeScreen } from "@/components/wedding/vendor-wedding-home-screen";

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
  const { savePhotoPublish } = await import("@/server/actions/ai-settings");
  const [{ data: directory }, { data: feed }, crewResult, { data: quotes }] = await Promise.all([
    supabase.rpc("wedding_directory", { p_wedding_id: id }),
    supabase.from("calendar_feeds").select("token, revoked_at").eq("user_id", space.session.userId).maybeSingle(),
    space.session.vendor
      ? supabase.from("crew_members").select("name, role, phone").eq("vendor_id", space.session.vendor.id).eq("active", true)
      : Promise.resolve({ data: [] }),
    supabase.from("quotes").select("status").eq("wedding_id", id),
  ]);
  const crew = crewResult.data;
  const signed = (quotes ?? []).some((quote) => quote.status === "accepted" || quote.status === "signed" || quote.status === "invoiced");
  const contacts = [
    ...(directory ?? [])
      .filter((person) => person.user_id !== space.session.userId)
      .map((person) => ({
        name: person.business_name || person.full_name || "Contact",
        role: person.member_role === "couple" ? "Mariés" : tradeLabel(person.category, "Prestataire"),
        phone: person.phone,
      })),
    ...(crew ?? []).map((person) => ({ name: person.name, role: person.role || "Second shooter", phone: person.phone || null })),
  ];
  return (
    <>
    <form action={savePhotoPublish} className="px-5 py-3">
      <input type="hidden" name="wedding_id" value={id} />
      <label>
        <input type="checkbox" name="photo_publish_ok" defaultChecked={Boolean(space.wedding.photo_publish_ok)} /> Ajouter une autorisation de publication des photos
      </label>
      <p className="fine">Cette autorisation est présentée séparément au couple. Vous êtes responsable du recueil des autorisations nécessaires pour les personnes photographiées.</p>
      <button className="btn small" type="submit">
        Enregistrer
      </button>
    </form>
    <VendorWeddingHomeScreen
      weddingId={id}
      partnerOne={space.wedding.partner_one_name}
      partnerTwo={space.wedding.partner_two_name}
      weddingDate={space.wedding.wedding_date}
      venueName={space.wedding.venue_name}
      category={space.session.vendor?.category && isVendorCategory(space.session.vendor.category) ? space.session.vendor.category : null}
      contacts={contacts}
      calendarHref={feed?.token && !feed.revoked_at ? `/api/calendar/${feed.token}` : "/reglages?v=agenda"}
      signed={signed}
      coupleJoined={space.members.some((member) => member.role === "couple")}
    />
    </>
  );
}
