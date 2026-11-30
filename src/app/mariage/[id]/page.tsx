import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHome, AppHomeSkeleton } from "@/components/home/app-home";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewForm } from "@/components/wedding/review-form";
import { homeApps, homeDetails, nextHomeAction, weatherLine } from "@/lib/domain/home-apps";
import { canSeeShots } from "@/lib/domain/trades";
import { loadHomeCounts } from "@/server/home-counts";
import { loadHomeQuick } from "@/server/home-quick";
import { todayIso } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { recommendVendor } from "@/server/actions/relay";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Mariage" };

export default function WeddingPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reco?: string }>;
}) {
  return (
    <Suspense fallback={<AppHomeSkeleton />}>
      <WeddingOverviewPage {...props} />
    </Suspense>
  );
}

async function WeddingOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reco?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const vendorIds = space.members.filter((member) => member.role === "vendor").map((member) => member.userId);
  const [vendors, questions, items, practical, requests, slots] = await Promise.all([
    vendorIds.length
      ? supabase.from("vendor_profiles").select("id, business_name, user_id").in("user_id", vendorIds)
      : Promise.resolve({ data: [] as { id: string; business_name: string; user_id: string }[] }),
    supabase.from("questionnaires").select("id").eq("wedding_id", id),
    supabase.from("questionnaire_items").select("answer, questionnaire_id"),
    supabase.from("wedding_practical").select("ceremony_address, reception_address, postal_address, notes").eq("wedding_id", id).maybeSingle(),
    supabase.from("wedding_document_requests").select("status").eq("wedding_id", id),
    supabase.from("timeline_slots").select("id").eq("wedding_id", id),
  ]);
  const questionIds = new Set((questions.data ?? []).map((row) => row.id));
  const unanswered = (items.data ?? []).filter((row) => questionIds.has(row.questionnaire_id) && !row.answer.trim()).length;
  const sheet = practical.data;
  const filled = Boolean(
    sheet && [sheet.ceremony_address, sheet.reception_address, sheet.postal_address, sheet.notes].some((value) => value.trim()),
  );
  const viewerRole = space.role === "couple" || space.actingAsCouple ? "couple" : "vendor";
  const days = daysUntil(space.wedding.wedding_date, todayIso());
  const documentsDue = (requests.data ?? []).filter((row) => row.status === "needed" || row.status === "correction").length;
  const { count: weatherChecks } =
    days !== null && days >= 0 && days <= 14
      ? await supabase.from("weather_checks").select("wedding_id", { count: "exact", head: true }).eq("wedding_id", id)
      : { count: 0 };
  const category = space.actingAsCouple ? null : space.session.vendor?.category ?? null;
  const counts = await loadHomeCounts(id, space.session.userId);
  const apps = homeApps({
    role: viewerRole,
    category,
    weddingId: id,
    badges: { documents: documentsDue, questions: unanswered },
    details: homeDetails(counts),
  });
  const quick = await loadHomeQuick({
    weddingId: id,
    userId: space.session.userId,
    role: viewerRole,
    canAddGuest: apps.some((app) => app.id === "guests"),
    canSeat: viewerRole === "couple",
    canToggleShot: canSeeShots(viewerRole, category),
    canAsk: viewerRole === "vendor" && category === "photographer",
  });
  return (
    <div className="grid min-w-0 gap-10">
      <AppHome
        days={days}
        next={nextHomeAction({
          weddingId: id,
          role: viewerRole,
          days,
          hasPlace: counts.places > 0 || filled || Boolean(space.wedding.venue_name.trim() || space.wedding.venue_city.trim()),
          hasTimeline: (slots.data ?? []).length > 0,
          pendingSign: false,
        })}
        weather={weatherLine(days, (weatherChecks ?? 0) > 0)}
        apps={apps}
        quick={quick}
        weddingId={id}
      />
      {space.actingAsCouple ? (
        <ReviewForm weddingId={id} vendors={(vendors.data ?? []).map((vendor) => ({ id: vendor.id, name: vendor.business_name }))} />
      ) : null}
      {space.role === "vendor" && !space.actingAsCouple && space.wedding.wedding_date < todayIso() ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Recommander un confrère</h2>
          <p className="text-sm text-muted">Le lien compte les clics et les demandes de devis qui en viennent.</p>
          {query.reco ? <p className="break-all text-sm">{siteUrl()}/r/{query.reco}</p> : null}
          {(vendors.data ?? [])
            .filter((vendor) => vendor.user_id !== space.session.userId)
            .map((vendor) => (
              <form key={vendor.id} action={recommendVendor}>
                <input type="hidden" name="wedding_id" value={id} />
                <input type="hidden" name="vendor_id" value={vendor.id} />
                <Button type="submit" variant="secondary">
                  Lien pour {vendor.business_name}
                </Button>
              </form>
            ))}
        </Card>
      ) : null}
    </div>
  );
}
