import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHome, AppHomeSkeleton } from "@/components/home/app-home";
import { CoupleFoyer } from "@/components/wedding/couple-foyer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewForm } from "@/components/wedding/review-form";
import { homeApps, homeAttention, homeDetails, nextHomeAction, weatherLine } from "@/lib/domain/home-apps";
import { canSeeShots } from "@/lib/domain/trades";
import { loadHomeCounts } from "@/server/home-counts";
import { loadHomeQuick } from "@/server/home-quick";
import { todayIso } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { shareableUrl } from "@/server/site-url";
import { createClient } from "@/lib/supabase/server";
import { recommendVendor } from "@/server/actions/relay";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Mariage" };

export default function WeddingPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reco?: string; prep?: string }>;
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
  searchParams: Promise<{ reco?: string; prep?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const vendorIds = space.members.filter((member) => member.role === "vendor").map((member) => member.userId);
  const [vendors, questions, items, requests, slots] = await Promise.all([
    vendorIds.length
      ? supabase.from("vendor_profiles").select("id, business_name, user_id").in("user_id", vendorIds)
      : Promise.resolve({ data: [] as { id: string; business_name: string; user_id: string }[] }),
    supabase.from("questionnaires").select("id").eq("wedding_id", id),
    supabase.from("questionnaire_items").select("answer, questionnaire_id"),
    supabase.from("wedding_document_requests").select("status").eq("wedding_id", id),
    supabase.from("timeline_slots").select("id").eq("wedding_id", id),
  ]);
  const questionIds = new Set((questions.data ?? []).map((row) => row.id));
  const unanswered = (items.data ?? []).filter((row) => questionIds.has(row.questionnaire_id) && !row.answer.trim()).length;
  const viewerRole = space.role === "couple" || space.actingAsCouple ? "couple" : "vendor";
  const days = daysUntil(space.wedding.wedding_date, todayIso());
  if (days === 0 && query.prep !== "1") redirect(`/mariage/${id}/jour-j`);
  if (viewerRole === "couple") return <CoupleFoyer weddingId={id} />;
  const documentsDue = (requests.data ?? []).filter((row) => row.status === "needed" || row.status === "correction").length;
  const { count: weatherChecks } =
    days !== null && days >= 0 && days <= 14
      ? await supabase.from("weather_checks").select("wedding_id", { count: "exact", head: true }).eq("wedding_id", id)
      : { count: 0 };
  const category = space.actingAsCouple ? null : space.session.vendor?.category ?? null;
  const counts = await loadHomeCounts(id, space.session.userId, false);
  const apps = homeApps({
    role: viewerRole,
    category,
    weddingId: id,
    badges: { documents: documentsDue, questions: unanswered },
    details: homeDetails(counts),
    attention: homeAttention(counts),
  });
  const quick = await loadHomeQuick({
    weddingId: id,
    userId: space.session.userId,
    role: viewerRole,
    canAddGuest: apps.some((app) => app.id === "guests"),
    canSeat: false,
    canToggleShot: canSeeShots(viewerRole, category),
    canAsk: viewerRole === "vendor" && category === "photographer",
    weddingDate: space.wedding.wedding_date,
    daysUntil: days,
  });
  const next = nextHomeAction({
    weddingId: id,
    role: viewerRole,
    days,
    hasPlace: counts.places > 0,
    hasTimeline: (slots.data ?? []).length > 0,
    pendingSign: documentsDue > 0,
  });
  return (
    <div className="grid min-w-0 gap-10">
      <section className="rounded-3xl bg-ivory px-5 py-5 text-ink">
        <p className="text-sm text-muted">Ce qu&apos;il reste à faire</p>
        <h2 className="mt-2 text-2xl font-medium">{next?.label ?? "Rien d'urgent"}</h2>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {next ? (
            <Link href={next.href} className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-base text-ivory">
              {next.label}
            </Link>
          ) : null}
          <Link href={`/mariage/${id}/jour-j`} className="inline-flex min-h-12 items-center justify-center rounded-full border border-line px-5 text-base text-ink">
            Mode Jour J
          </Link>
        </div>
      </section>
      {viewerRole === "vendor" ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href={`/mariage/${id}/devis`} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-5 text-base font-medium text-ivory sm:w-auto">
            Devis et factures
          </Link>
          {!space.members.some((member) => member.role === "couple") ? (
            <Link href={`/mariage/${id}/inviter`} className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line px-5 text-base font-medium text-ink sm:w-auto">
              Inviter le couple
            </Link>
          ) : null}
        </div>
      ) : null}
      <AppHome
        days={days}
        next={null}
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
          {query.reco ? <p className="break-all text-sm">{shareableUrl(`/r/${query.reco}`)}</p> : null}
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
