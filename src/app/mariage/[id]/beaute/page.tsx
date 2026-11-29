import type { Metadata } from "next";
import { BeautyBoard } from "@/components/wedding/beauty-board";
import { Card } from "@/components/ui/card";
import { isBeautyService, type BeautySlot } from "@/lib/domain/beauty";
import { canEditBeauty, canSeeBeauty } from "@/lib/domain/trades";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Beauté" };

export default async function BeautyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const couple = space.role === "couple" || space.actingAsCouple;
  const category = couple ? null : (space.session.vendor?.category ?? null);
  const role = couple ? "couple" : "vendor";
  if (!canSeeBeauty(role, category)) {
    return (
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink">Beauté</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Le planning reste chez les mariés, la coiffure, le maquillage et le photographe.
        </p>
      </Card>
    );
  }
  const supabase = await createClient();
  const [plan, slotsResult] = await Promise.all([
    supabase.from("beauty_plans").select("depart_at").eq("wedding_id", id).maybeSingle(),
    supabase.from("beauty_slots").select("id, person, service, starts_at, duration_min, stylist, sort_order").eq("wedding_id", id).order("sort_order"),
  ]);
  const pending = Boolean(
    (plan.error && /beauty_plans/i.test(plan.error.message ?? "") && /schema cache|does not exist|could not find/i.test(plan.error.message ?? ""))
      || (slotsResult.error && /beauty_slots/i.test(slotsResult.error.message ?? "") && /schema cache|does not exist|could not find/i.test(slotsResult.error.message ?? "")),
  );
  const slots: BeautySlot[] = (slotsResult.data ?? []).flatMap((row) => {
    if (!isBeautyService(row.service)) return [];
    return [{
      id: row.id,
      person: row.person,
      service: row.service,
      durationMin: row.duration_min,
      stylist: row.stylist,
      startsAt: row.starts_at ? row.starts_at.slice(0, 5) : null,
    }];
  });
  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <header>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Beauté</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Coiffure et maquillage, calés pour finir au départ vers la cérémonie. La coiffure et le maquillage modifient. Le photographe lit, pour les photos des préparatifs.
        </p>
      </header>
      <BeautyBoard
        weddingId={id}
        depart={plan.data?.depart_at?.slice(0, 5) ?? ""}
        slots={slots}
        editable={canEditBeauty(role, category)}
        pending={pending}
      />
    </div>
  );
}
