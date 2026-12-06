import type { Metadata } from "next";
import { BeautyBoard } from "@/components/wedding/beauty-board";
import { Card } from "@/components/ui/card";
import { isBeautyService, type BeautySlot, type ServiceOrder } from "@/lib/domain/beauty";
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
  const plan = await supabase.from("beauty_plans").select("depart_at, service_order").eq("wedding_id", id).maybeSingle();
  const slotsResult = await supabase.from("beauty_slots").select("id, person, service, starts_at, duration_min, stylist, sort_order").eq("wedding_id", id).order("sort_order");
  let depart = plan.data?.depart_at ?? "";
  let order: ServiceOrder = plan.data?.service_order === "makeup_then_hair" ? "makeup_then_hair" : "hair_then_makeup";
  if (plan.error && /service_order/i.test(plan.error.message ?? "")) {
    const again = await supabase.from("beauty_plans").select("depart_at").eq("wedding_id", id).maybeSingle();
    depart = again.data?.depart_at ?? "";
    order = "hair_then_makeup";
  }
  const pending = Boolean(
    (plan.error && /beauty_plans/i.test(plan.error.message ?? "") && /schema cache|does not exist|could not find/i.test(plan.error.message ?? "") && !/service_order/i.test(plan.error.message ?? ""))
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
          Coiffure puis maquillage pour une même personne, et les clientes d&apos;une même coiffeuse à la suite. L&apos;alerte de chevauchement se met à jour pendant la saisie. La coiffure et le maquillage modifient. Le photographe lit.
        </p>
      </header>
      <BeautyBoard
        weddingId={id}
        depart={depart.slice(0, 5)}
        slots={slots}
        editable={canEditBeauty(role, category)}
        pending={pending}
        order={order}
      />
    </div>
  );
}
