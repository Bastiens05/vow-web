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
  const cards = await supabase.rpc("wedding_vendor_cards" as never, { p_wedding: id } as never);
  let vendors = ((cards.data ?? []) as Array<{ id: string; business_name: string }>).map((vendor) => ({
    id: vendor.id,
    name: vendor.business_name,
  }));
  if (cards.error || vendors.length === 0) {
    const { data: directory } = await supabase.rpc("wedding_directory", { p_wedding_id: id });
    const userIds = (directory ?? []).filter((person) => person.member_role === "vendor").map((person) => person.user_id);
    const { data: profiles } = userIds.length
      ? await supabase.from("vendor_profiles").select("id, business_name, user_id").in("user_id", userIds)
      : { data: [] as { id: string; business_name: string; user_id: string }[] };
    vendors = (directory ?? [])
      .filter((person) => person.member_role === "vendor")
      .map((person) => {
        const profile = (profiles ?? []).find((row) => row.user_id === person.user_id);
        return {
          id: profile?.id ?? person.user_id,
          name: person.business_name || person.full_name || "Prestataire",
        };
      })
      .filter((vendor) => vendor.id);
  }

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-8">
      <h1 className="text-4xl font-semibold tracking-tight">Avis</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Votre avis est publié même si la vitrine du prestataire n&apos;est pas encore en ligne. Il pourra le signaler,
        sans le masquer.
      </p>
      <div className="mt-6">
        {vendors.length === 0 ? (
          <p className="text-sm text-muted">Aucun prestataire n&apos;est encore rattaché à votre mariage.</p>
        ) : (
          <ReviewForm weddingId={id} vendors={vendors} />
        )}
      </div>
    </div>
  );
}
