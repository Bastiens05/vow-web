import type { Metadata } from "next";
import { CoupleJour } from "@/components/wedding/couple-jour";
import { JourPanel } from "@/components/wedding/jour-panel";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { CIRCLE_CONTACTS, parseCircleContacts } from "@/lib/domain/circle";
import { compareWeddingTimes, formatFrenchClock, parisClockMinutes } from "@/lib/domain/day";
import { jourStatuses, plainParisMinutes } from "@/lib/domain/jour-status";
import { factsFromJson } from "@/lib/domain/profile";
import { formatLongDate, todayIso } from "@/lib/domain/format";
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
  const daysLeft = daysUntil(space.wedding.wedding_date, todayIso());
  const nowMinutes = parisClockMinutes();
  const factRow = couple
    ? await supabase.from("wedding_profile").select("facts").eq("wedding_id", id).maybeSingle()
    : null;
  const slice = couple ? null : await supabase.rpc("my_profile_slice", { p_wedding: id });
  const extras = parseCircleContacts(factsFromJson(couple ? factRow?.data?.facts : slice?.data)[CIRCLE_CONTACTS]);
  if (couple) {
    const ordered = [...slots].sort((a, b) => compareWeddingTimes(a.startsAt, b.startsAt));
    const weddingDay = daysLeft === 0;
    const badges = jourStatuses(ordered.map((slot) => slot.startsAt), plainParisMinutes(), weddingDay, daysLeft);
    const liveIndex = badges.findIndex((badge) => badge.tone === "en-cours");
    const upcomingIndex = badges.findIndex((badge) => badge.tone === "a-venir");
    const focus = liveIndex >= 0 ? liveIndex : upcomingIndex;
    const next = focus >= 0 ? ordered[focus] ?? null : null;
    const one = space.wedding.partner_one_name.trim();
    const two = space.wedding.partner_two_name.trim();
    const letters = [one, two].map((name) => name[0]?.toUpperCase() ?? "").join("") || "M";
    return (
      <CoupleJour
        weddingId={id}
        names={[one, two].filter(Boolean).join(" & ") || space.title}
        initials={letters}
        dateLabel={weekdayDate(space.wedding.wedding_date)}
        venue={venue}
        initialClock={parisLabel()}
        live={daysLeft === 0}
        nextLabel={next?.title ?? null}
        nextTime={next ? formatFrenchClock(next.startsAt.slice(0, 5)) : null}
        vendors={contacts.map((person) => {
          const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
          const name = person.business_name || person.full_name || trade;
          return { id: person.user_id, trade, name, initials: mark(name) };
        })}
        steps={ordered.map((slot, index) => {
          const badge = badges[index] ?? { label: "À venir" as const, tone: "a-venir" as const };
          return {
            id: slot.id,
            time: formatFrenchClock(slot.startsAt.slice(0, 5)),
            title: slot.title,
            place: slot.place,
            label: badge.label,
            tone: badge.tone,
          };
        })}
      />
    );
  }
  return (
    <JourPanel
      weddingId={id}
      audience={couple ? "Espace mariés" : "Espace prestataire"}
      backHref={`/mariage/${id}?prep=1`}
      slots={slots}
      names={names}
      daysLeft={daysLeft}
      nowMinutes={nowMinutes}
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

function weekdayDate(iso: string | null) {
  if (!iso) return formatLongDate(iso);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return formatLongDate(iso);
  const label = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function parisLabel(now = new Date()) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
}

function mark(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "P";
}
