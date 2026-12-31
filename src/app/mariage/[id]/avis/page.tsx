import type { Metadata } from "next";
import { ReviewForm } from "@/components/wedding/review-form";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Avis" };

export default async function WeddingReviewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  if (!space.actingAsCouple) {
    return (
      <div className="mx-auto w-full max-w-lg px-5 py-8">
        <h1 className="text-4xl font-semibold tracking-tight">Avis</h1>
        <p className="mt-3 text-sm text-muted">Les avis se déposent depuis l&apos;espace des mariés.</p>
      </div>
    );
  }
  const supabase = await createClient();
  const vendorIds = space.members.filter((member) => member.role === "vendor").map((member) => member.userId);
  const { data: vendors } = vendorIds.length
    ? await supabase.from("vendor_profiles").select("id, business_name, user_id").in("user_id", vendorIds)
    : { data: [] as { id: string; business_name: string; user_id: string }[] };

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-8">
      <h1 className="text-4xl font-semibold tracking-tight">Avis</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Votre avis est publié sur la vitrine du prestataire. Il pourra le signaler, sans le masquer.
      </p>
      <div className="mt-6">
        <ReviewForm
          weddingId={id}
          vendors={(vendors ?? []).map((vendor) => ({ id: vendor.id, name: vendor.business_name }))}
        />
      </div>
    </div>
  );
}
