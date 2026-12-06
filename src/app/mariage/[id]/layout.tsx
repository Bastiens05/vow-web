import { redirect } from "next/navigation";
import { WeddingChrome } from "@/components/wedding/wedding-chrome";
import { categoryLabel } from "@/lib/domain/categories";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";

export default async function WeddingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();
  const supabase = await createClient();
  const { data: member } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", id)
    .eq("user_id", session.userId)
    .maybeSingle();
  if (!member) {
    const { data: staff } = await supabase.rpc("is_wedding_staff", { p_wedding: id });
    if (!staff) redirect("/mariages");
  }
  const space = await getWeddingSpace(id);
  const weddings = await listMyWeddings(space.session.userId);
  const vendor = space.session.profile.role === "vendor";
  const coupleView = space.role === "couple" || space.actingAsCouple;
  const namedVenue = [space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(" · ");
  const { data: stepPlaces } = namedVenue
    ? { data: [] as { place: string }[] }
    : await supabase.from("timeline_slots").select("place").eq("wedding_id", id).order("sort_order");
  const venue = namedVenue || (stepPlaces ?? []).map((slot) => slot.place.trim()).find((place) => place.length > 0) || "";
  const roleLine = coupleView
    ? "Espace mariés"
    : vendor
      ? `Espace prestataire${space.session.vendor ? ` · ${categoryLabel(space.session.vendor.category)}` : ""}`
      : "Espace";
  return (
    <WeddingChrome
      id={id}
      coupleView={coupleView}
      weddings={weddings.map((wedding) => ({
        id: wedding.id,
        title: weddingTitle(wedding.partner_one_name, wedding.partner_two_name),
        date: wedding.wedding_date,
        isDemo: wedding.is_demo,
      }))}
      title={space.title}
      dateLabel={formatLongDate(space.wedding.wedding_date)}
      venue={venue}
      roleLine={roleLine}
      inviteHref={!coupleView && vendor && !space.members.some((member) => member.role === "couple") ? `/mariage/${id}/inviter` : null}
      readOnly={space.readOnly}
    >
      {children}
    </WeddingChrome>
  );
}
