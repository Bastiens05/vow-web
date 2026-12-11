import type { Metadata } from "next";
import { PrintButton } from "@/components/wedding/print-button";
import { SeatBoard, type SeatGuest, type SeatTable } from "@/components/wedding/seat-board";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { isDiet, parseAllergens, type Allergen, type Diet } from "@/lib/domain/diets";
import { isTableShape, type TableShape } from "@/lib/domain/seating";
import { canSeeSeating, canSeeSeatingDiets } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { addTable } from "@/server/actions/suite";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Plan de table" };

export default async function TablesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const category = couple ? null : (space.session.vendor?.category ?? null);
  const viewRole = couple ? "couple" : "vendor";
  if (!canSeeSeating(viewRole, category)) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Plan de table</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Le plan de table reste chez les mariés, le traiteur, le lieu et le wedding planner.
        </p>
      </Card>
    );
  }
  const showDiets = canSeeSeatingDiets(viewRole, category);
  const supabase = await createClient();
  const [tablesResult, guestsResult, seatsResult, dietsResult] = await Promise.all([
    supabase.from("seating_tables").select("id, name, capacity, shape, sort_order").eq("wedding_id", id).order("sort_order"),
    supabase.from("guests").select("id, full_name").eq("wedding_id", id).order("full_name"),
    supabase.from("seating_assignments").select("guest_id, table_id"),
    showDiets
      ? supabase.from("guest_diets").select("guest_id, diet, allergens").eq("wedding_id", id)
      : Promise.resolve({ data: [] as { guest_id: string; diet: string; allergens: string[] }[], error: null }),
  ]);
  let shapesReady = !tablesResult.error;
  let tableRows = tablesResult.data ?? [];
  if (tablesResult.error && /shape/i.test(tablesResult.error.message ?? "")) {
    shapesReady = false;
    const again = await supabase.from("seating_tables").select("id, name, capacity, sort_order").eq("wedding_id", id).order("sort_order");
    tableRows = (again.data ?? []).map((table) => ({ ...table, shape: "round" }));
  }
  const tables: SeatTable[] = tableRows.flatMap((table) => {
    const shape: TableShape = isTableShape(table.shape) ? table.shape : "round";
    return [{ id: table.id, name: table.name, capacity: table.capacity, shape }];
  });
  const allowed = new Set(tables.map((table) => table.id));
  const seatOf = new Map((seatsResult.data ?? []).filter((seat) => allowed.has(seat.table_id)).map((seat) => [seat.guest_id, seat.table_id]));
  const diets = new Map<string, { diet: Diet | null; allergens: Allergen[] }>();
  for (const row of dietsResult.data ?? []) {
    diets.set(row.guest_id, {
      diet: isDiet(row.diet) ? row.diet : null,
      allergens: parseAllergens(row.allergens ?? []) ?? [],
    });
  }
  const guests: SeatGuest[] = (guestsResult.data ?? []).map((guest) => ({
    id: guest.id,
    fullName: guest.full_name,
    tableId: seatOf.get(guest.id) ?? null,
    diet: showDiets ? (diets.get(guest.id)?.diet ?? null) : null,
    allergens: showDiets ? (diets.get(guest.id)?.allergens ?? []) : [],
  }));
  return (
    <div className="grid min-w-0 max-w-full gap-6">
      <style>{printCss}</style>
      <header className="flex min-w-0 flex-col gap-3 print:hidden sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Plan de table</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            {couple
              ? "Glissez un invité, au doigt ou à la souris. Au clavier, ouvrez Placer à…. Le traiteur, le lieu et le wedding planner lisent le plan. Seul le traiteur voit les régimes."
              : showDiets
                ? "Lecture seule. Tables, noms et régimes."
                : "Lecture seule. Tables et noms. Les régimes restent chez les mariés et le traiteur."}
          </p>
        </div>
        <PrintButton />
      </header>
      {!shapesReady ? <Alert tone="info">La forme des tables sera enregistrée dès que la base aura été mise à jour.</Alert> : null}
      {couple && shapesReady ? (
        <form action={addTable} className="grid min-w-0 gap-3 rounded-3xl border border-line bg-paper p-4 print:hidden sm:grid-cols-2">
          <input type="hidden" name="wedding_id" value={id} />
          <Field label="Nom ou numéro">
            <TextInput name="name" required maxLength={40} placeholder="Table 1" />
          </Field>
          <Field label="Forme">
            <SelectInput name="shape" defaultValue="round">
              <option value="round">Ronde</option>
              <option value="rect">Rectangulaire</option>
            </SelectInput>
          </Field>
          <Field label="Places">
            <TextInput name="capacity" type="number" min={1} max={30} defaultValue={8} required />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary">
              Ajouter la table
            </Button>
          </div>
        </form>
      ) : null}
      <SeatBoard weddingId={id} guests={guests} tables={tables} editable={couple} showDiets={showDiets} shapesReady={shapesReady} />
    </div>
  );
}

const printCss = `
@media print {
  body * { visibility: hidden; }
  .seating-print, .seating-print * { visibility: visible; }
  .seating-print { display: block !important; position: absolute; left: 0; top: 0; width: 100%; background: white; color: black; }
  .seating-page { break-after: page; padding: 24px; }
}
`;
