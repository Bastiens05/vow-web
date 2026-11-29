import type { Metadata } from "next";
import { RetroBoard } from "@/components/wedding/retro-board";
import { Card } from "@/components/ui/card";
import { todayIso } from "@/lib/domain/format";
import { tradesFromDirectory } from "@/lib/domain/retro";
import { createClient } from "@/lib/supabase/server";
import { loadRetroplanning } from "@/server/actions/retro";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Rétroplanning" };

export default async function RetroplanningPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  if (!couple) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Rétroplanning</h1>
        <p className="mt-2 text-sm text-muted">Le rétroplanning reste chez les mariés.</p>
      </Card>
    );
  }
  const supabase = await createClient();
  const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
  const trades = tradesFromDirectory(directory ?? []);
  const today = todayIso();
  const plan = await loadRetroplanning(id, space.wedding.wedding_date, trades);
  return (
    <div className="min-w-0">
      <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Rétroplanning</h1>
      <p className="mt-2 text-sm text-muted">Les échéances partent de la date du mariage et des métiers déjà là. Vous pouvez tout modifier.</p>
      <div className="mt-6">
        <RetroBoard weddingId={id} tasks={plan.tasks} today={today} pending={plan.pending} />
      </div>
    </div>
  );
}
