import { redirect } from "next/navigation";
import { WeddingNavRole } from "@/components/layout/back-nav";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";

export default async function WeddingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();
  const supabase = await createClient();
  const { data: member } = await supabase
    .from("wedding_members")
    .select("user_id")
    .eq("wedding_id", id)
    .eq("user_id", session.userId)
    .maybeSingle();
  if (!member) {
    const { data: staff } = await supabase.rpc("is_wedding_staff", { p_wedding: id });
    if (!staff) redirect("/mariages");
  }
  const space = await getWeddingSpace(id);
  return (
    <>
      <WeddingNavRole actingAsCouple={space.actingAsCouple} />
      {children}
    </>
  );
}
