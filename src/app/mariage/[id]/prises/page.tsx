import type { Metadata } from "next";
import { ShotList, type ShotRow } from "@/components/wedding/shot-list";
import { Card } from "@/components/ui/card";
import { canSeeShots } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Prises" };

export default async function ShotsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const category = couple ? null : (space.session.vendor?.category ?? null);
  if (!canSeeShots(couple ? "couple" : "vendor", category)) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Prises</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Cette liste reste chez les mariés, le photographe et le vidéaste.
        </p>
      </Card>
    );
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shot_items")
    .select("id, kind, title, people, done_at, sort_order")
    .eq("wedding_id", id)
    .order("sort_order");
  const pending = Boolean(error && /shot_items/i.test(error.message ?? "") && /schema cache|does not exist|could not find/i.test(error.message ?? ""));
  const shots: ShotRow[] = (data ?? []).flatMap((row) => {
    if (row.kind !== "group" && row.kind !== "moment") return [];
    return [{ id: row.id, kind: row.kind, title: row.title, people: row.people, done: Boolean(row.done_at) }];
  });
  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <header>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Prises</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Groupes et moments à ne pas manquer. Le préremplissage reprend les familles parmi les invités. Le photographe et le vidéaste de ce mariage peuvent modifier la liste.
        </p>
      </header>
      <ShotList weddingId={id} shots={shots} pending={pending} />
    </div>
  );
}
