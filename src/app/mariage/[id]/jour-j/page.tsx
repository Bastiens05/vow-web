import type { Metadata } from "next";
import Link from "next/link";
import { DayFrieze, PlaceLink } from "@/components/wedding/day-frieze";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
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
  const days = daysUntil(space.wedding.wedding_date, todayIso());
  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg bg-[#0A0A0A] px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] text-[#F5F1EA]">
      <Link href={`/mariage/${id}?prep=1`} className="inline-flex min-h-11 items-center text-sm text-[#d4cdc2] underline">
        Retour à la préparation
      </Link>
      <div className="mt-4">
        <DayFrieze
          slots={slots}
          names={names}
          weddingDay={days === 0}
          nowMinutes={parisClockMinutes()}
          daysLeft={days}
          canAdd={false}
        />
      </div>
      <section className="mt-8">
        <h2 className="text-sm uppercase tracking-[0.16em] text-[#d4cdc2]">Contacts</h2>
        <ul className="mt-3 grid gap-2">
          {contacts.length === 0 ? <li className="text-sm text-[#d4cdc2]">Aucun téléphone enregistré.</li> : null}
          {contacts.map((person) => {
            const trade = person.category && isVendorCategory(person.category) ? categoryLabel(person.category) : "Prestataire";
            const label = person.business_name || person.full_name || trade;
            const phone = person.phone?.replace(/\s/g, "") ?? "";
            return (
              <li key={person.user_id} className="flex min-h-11 items-center justify-between gap-3">
                <span>
                  <span className="block">{label}</span>
                  <span className="text-sm text-[#d4cdc2]">{trade}</span>
                </span>
                {phone ? (
                  <a className="inline-flex min-h-11 items-center rounded-full border border-[rgba(245,241,234,0.35)] px-4" href={`tel:${phone}`}>
                    Appeler
                  </a>
                ) : (
                  <span className="text-sm text-[#d4cdc2]">Pas de numéro</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {venue ? (
        <section className="mt-8">
          <h2 className="text-sm uppercase tracking-[0.16em] text-[#d4cdc2]">Lieu</h2>
          <PlaceLink label={venue} />
        </section>
      ) : null}
      <Link href={`/mariage/${id}/messages`} className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#F5F1EA] text-base text-[#0A0A0A]">
        {couple ? "Écrire un message" : "Message au couple"}
      </Link>
    </div>
  );
}
