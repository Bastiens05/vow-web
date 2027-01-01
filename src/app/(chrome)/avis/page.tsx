import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FlagReviewForm } from "@/components/reviews/flag-review-form";
import { Card } from "@/components/ui/card";
import { formatLongDate } from "@/lib/domain/format";
import { reviewFlagLabel, reviewIsPublic } from "@/lib/domain/reviews";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Avis" };

export default async function VendorReviewsPage() {
  const session = await requireSession();
  if (session.profile.role !== "vendor" || !session.vendor) redirect("/espace");
  const supabase = await createClient();
  const detailed = await supabase
    .from("reviews")
    .select("id, rating, body, status, created_at, flag_reason, flag_comment")
    .eq("vendor_id", session.vendor.id)
    .order("created_at", { ascending: false });
  const fallback = detailed.error
    ? await supabase
        .from("reviews")
        .select("id, rating, body, status, created_at")
        .eq("vendor_id", session.vendor.id)
        .order("created_at", { ascending: false })
    : null;
  const reviews = (detailed.data ?? fallback?.data ?? []).filter((review) => reviewIsPublic(review.status) || review.status === "pending");

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="text-4xl font-semibold tracking-tight">Avis</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Les avis des couples restent visibles. Vous pouvez seulement les signaler, avec un motif. Un administrateur Ringlink décide ensuite.
      </p>
      <div className="mt-6 grid gap-3">
        {reviews.length === 0 ? <p className="text-sm text-muted">Aucun avis pour le moment.</p> : null}
        {reviews.map((review) => (
          <Card key={review.id}>
            <p className="text-sm text-gold-deep">{review.rating}/5</p>
            <p className="mt-1 text-xs text-muted">{formatLongDate(review.created_at)}</p>
            {review.body ? <p className="mt-2 text-sm leading-6">{review.body}</p> : null}
            {review.status === "flagged" ? (
              <p className="mt-3 text-sm text-muted">
                Signalé · {reviewFlagLabel("flag_reason" in review && typeof review.flag_reason === "string" ? review.flag_reason : null)}. En attente d&apos;un administrateur Ringlink.
              </p>
            ) : (
              <FlagReviewForm reviewId={review.id} />
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
