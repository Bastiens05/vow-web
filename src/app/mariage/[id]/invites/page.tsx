import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { PracticalBoard } from "@/components/wedding/practical-board";
import { rsvpForGuest, rsvpTotals } from "@/lib/domain/rsvp";
import { canSeeSheet } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { getPracticalSheet, getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Invités" };

export default async function GuestsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const viewRole = space.actingAsCouple ? "couple" : space.role;
  const category = space.actingAsCouple ? null : (space.session.vendor?.category ?? null);
  const couple = viewRole === "couple";
  const canEdit = couple || canSeeSheet(viewRole, category, "guests");
  const sheet = await getPracticalSheet(id, { photos: false, guests: true });
  const supabase = await createClient();
  const { data: answers } = await supabase.from("rsvp_answers").select("full_name, attending").eq("wedding_id", id);
  const guests = sheet.guests.map((guest) => ({ ...guest, rsvp: rsvpForGuest(guest.full_name, answers ?? []) }));
  const totals = rsvpTotals(guests.map((guest) => guest.rsvp));
  return (
    <div className="grid min-w-0 gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Invités</h1>
          <p className="mt-1 text-sm text-muted">
            {guests.length === 0
              ? "La liste est encore vide."
              : `${guests.length} invité${guests.length > 1 ? "s" : ""} · ${totals.present} présent${totals.present > 1 ? "s" : ""} · ${totals.absent} absent${totals.absent > 1 ? "s" : ""} · ${totals.attente} en attente.`}
          </p>
        </div>
        {couple ? (
          <ButtonLink href={`/mariage/${id}/rsvp`} variant="secondary">
            Partager le lien
          </ButtonLink>
        ) : null}
      </header>
      <PracticalBoard
        weddingId={id}
        practical={sheet.practical}
        groups={[]}
        guests={guests}
        canEditDetails={false}
        showDetails={false}
        showPhotos={false}
        showGuests
        canEditPhotos={false}
        canEditGuests={canEdit}
        showMusic={false}
        showHeadings={false}
      />
    </div>
  );
}
