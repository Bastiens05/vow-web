import type { Metadata } from "next";
import { JourPanel } from "@/components/wedding/jour-panel";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { CIRCLE_CONTACTS, parseCircleContacts } from "@/lib/domain/circle";
import { factsFromJson } from "@/lib/domain/profile";
import { parisClockMinutes } from "@/lib/domain/day";
import { todayIso } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listTimeline } from "@/server/data";

export const metadata: Metadata = { title: "Jour J" };

export default async function JourJPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const slots = await listTimeline(id, space.session.userId);
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const couple = space.role === "couple" || space.actingAsCouple;
  const contacts = (directory ?? []).filter((person) => person.member_role === "vendor" && (couple || person.user_id !== space.session.userId));
  const names = new Map(
    contacts.map((person) => {
      const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
      return [person.user_id, person.business_name || person.full_name || trade] as const;
    }),
  );
  const venue = [space.wedding.venue_name, space.wedding.venue_city].map((value) => value.trim()).filter(Boolean).join(", ");
  const factRow = couple
    ? await supabase.from("wedding_profile").select("facts").eq("wedding_id", id).maybeSingle()
    : null;
  const slice = couple ? null : await supabase.rpc("my_profile_slice", { p_wedding: id });
  const extras = parseCircleContacts(factsFromJson(couple ? factRow?.data?.facts : slice?.data)[CIRCLE_CONTACTS]);
  return (
    <JourPanel
      weddingId={id}
      audience={couple ? "Espace mariés" : "Espace prestataire"}
      backHref={`/mariage/${id}?prep=1`}
      slots={slots}
      names={names}
      daysLeft={daysUntil(space.wedding.wedding_date, todayIso())}
      nowMinutes={parisClockMinutes()}
      contacts={contacts.map((person) => {
        const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
        return {
          id: person.user_id,
          name: person.business_name || person.full_name || trade,
          trade,
          phone: person.phone?.replace(/\s/g, "") ?? "",
        };
      }).concat(extras.map((contact) => ({
        id: contact.id,
        name: contact.name,
        trade: contact.trade,
        phone: contact.phone.replace(/\s/g, ""),
      })))}
      venue={venue}
      messageHref={`/mariage/${id}/messages`}
      messageLabel={couple ? "Écrire un message" : "Message au couple"}
    />
  );
}
