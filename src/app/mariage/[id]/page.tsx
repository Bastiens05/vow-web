import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHomeSkeleton } from "@/components/home/app-home";
import { TeslaWeddingHome, weddingTeslaModel } from "@/components/wedding/tesla-wedding-home";
import { CoupleFoyer } from "@/components/wedding/couple-foyer";
import { formatLongDate, todayIso } from "@/lib/domain/format";
import { daysUntil } from "@/lib/domain/next-actions";
import { createClient } from "@/lib/supabase/server";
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
  const { data: requests } = await supabase.from("wedding_document_requests").select("status").eq("wedding_id", id);
  const viewerRole = space.role === "couple" || space.actingAsCouple ? "couple" : "vendor";
  const days = daysUntil(space.wedding.wedding_date, todayIso());
  if (days === 0 && query.prep !== "1") redirect(`/mariage/${id}/jour-j`);
  if (viewerRole === "couple") return <CoupleFoyer weddingId={id} />;
  const documentsDue = (requests ?? []).filter((row) => row.status === "needed" || row.status === "correction").length;
  const model = weddingTeslaModel({
    weddingId: id,
    role: "vendor",
    dateLabel: formatLongDate(space.wedding.wedding_date),
    venue: [space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(" · "),
    quoteDetail: "Devis, factures et avoirs",
    documentDetail: documentsDue > 0 ? `${documentsDue} pièce${documentsDue > 1 ? "s" : ""} à suivre` : "Pièces du mariage",
  });
  return (
    <TeslaWeddingHome
      actions={model.actions}
      rows={model.rows}
      title={space.title}
      dateLabel={formatLongDate(space.wedding.wedding_date)}
      countdown={days === null ? undefined : days > 0 ? `J-${days}` : days === 0 ? "Aujourd'hui" : "Mariage passé"}
    />
  );
}
