import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { WeddingNavRole } from "@/components/layout/back-nav";
import { VendorWeddingFiche, weddingTabId } from "@/components/wedding/vendor-wedding-fiche";
import { daysUntil } from "@/lib/domain/next-actions";
import { coupleFullNames, formatLongDate, todayIso, weddingTitle } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace } from "@/server/data";
import { requireSession } from "@/server/session";
import { countUnreadAlerts, trialBanner } from "@/server/vendor-desk";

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
  const vendorView = session.profile.role === "vendor" && !space.actingAsCouple && space.role !== "couple";
  if (!vendorView) {
    return (
      <>
        <WeddingNavRole actingAsCouple={space.actingAsCouple} />
        {children}
      </>
    );
  }

  const path = (await headers()).get("x-vow-path") ?? `/mariage/${id}`;
  const [{ data: quotes }, unread] = await Promise.all([
    supabase.from("quotes").select("status").eq("wedding_id", id),
    countUnreadAlerts(session.userId),
  ]);
  const signed = (quotes ?? []).some((quote) => quote.status === "accepted" || quote.status === "signed" || quote.status === "invoiced");
  const days = space.wedding.wedding_date ? daysUntil(space.wedding.wedding_date, todayIso()) : null;
  const when = days === null ? "date à fixer" : days === 0 ? "aujourd'hui" : days < 0 ? "passé" : days === 1 ? "dans 1 jour" : `dans ${days} jours`;
  const vendorName = session.vendor?.business_name || session.profile.full_name || "Prestataire";
  const meta = [formatLongDate(space.wedding.wedding_date), space.wedding.venue_name || "Lieu à préciser"].filter(Boolean).join(" · ");

  return (
    <>
      <WeddingNavRole actingAsCouple={space.actingAsCouple} />
      <VendorWeddingFiche
        weddingId={id}
        title={
          coupleFullNames(
            space.wedding.partner_one_name,
            space.wedding.partner_one_last_name,
            space.wedding.partner_two_name,
            space.wedding.partner_two_last_name,
          ) || weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name)
        }
        meta={meta}
        status={`${signed ? "Signé" : "En cours"} · ${when} · ${vendorName}`}
        trial={trialBanner(session)}
        unread={unread}
        activeTab={weddingTabId(path, id)}
      >
        {children}
      </VendorWeddingFiche>
    </>
  );
}
