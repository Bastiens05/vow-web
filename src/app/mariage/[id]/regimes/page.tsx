import type { Metadata } from "next";
import { DietBoard } from "@/components/wedding/diet-board";
import { Card } from "@/components/ui/card";
import type { DietGuest } from "@/lib/domain/diets";
import { canSeeDiets } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { listGuestDiets } from "@/server/actions/diets";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Régimes" };

export default async function DietsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const category = couple ? null : (space.session.vendor?.category ?? null);
  if (!canSeeDiets(couple ? "couple" : "vendor", category)) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Régimes</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Les régimes et les allergies restent chez les mariés, le traiteur et le pâtissier.
        </p>
      </Card>
    );
  }

  const diets = await listGuestDiets(id);
  const guests = couple ? await coupleGuests(id, diets.rows) : diets.rows;
  return <DietBoard weddingId={id} guests={guests} canEdit={couple} pending={diets.pending} />;
}

async function coupleGuests(weddingId: string, diets: DietGuest[]): Promise<DietGuest[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("guests").select("id, full_name").eq("wedding_id", weddingId).order("full_name");
  const byId = new Map(diets.map((row) => [row.guestId, row]));
  const merged: DietGuest[] = (data ?? []).map((guest) => {
    const saved = byId.get(guest.id);
    if (saved) return { ...saved, fullName: guest.full_name };
    return { guestId: guest.id, fullName: guest.full_name, diet: "none", allergens: [], note: "", recorded: false };
  });
  for (const row of diets) {
    if (!merged.some((guest) => guest.guestId === row.guestId)) merged.push(row);
  }
  return merged.sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"));
}
