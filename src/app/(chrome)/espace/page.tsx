import type { Metadata } from "next";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorHomeScreen } from "@/components/wedding/vendor-home-screen";
import { CoupleCreateForm } from "@/components/account/couple-create-form";
import { daysUntil, heroCountdown } from "@/lib/domain/next-actions";
import { coupleHeroTitle, formatLongDate, formatWeekday, todayIso } from "@/lib/domain/format";
import { formatEuros } from "@/lib/domain/money";
import { urssafContribution, isUrssafNature } from "@/lib/domain/urssaf";
import { loadActivityProfile } from "@/server/activity-profile";
import { vendorGreetingName } from "@/lib/domain/vendor-space";
import { resolveCoupleWedding } from "@/server/couple-wedding";
import { partitionWeddings } from "@/lib/domain/access";
import { createClient } from "@/lib/supabase/server";
import { listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { loadMorningBrief } from "@/server/morning-brief";

export const metadata: Metadata = { title: "Accueil" };

export default async function DashboardPage() {
  const session = await requireSession();
  const weddings = await listMyWeddings(session.userId);
  const { upcoming, past } = partitionWeddings(
    weddings.map((wedding) => ({ ...wedding, weddingDate: wedding.wedding_date, isDemo: wedding.is_demo })),
    todayIso(),
  );
  const isVendor = session.profile.role === "vendor";
  const coupleWedding = await resolveCoupleWedding(weddings, session.userId);
  const datedUpcoming = upcoming.filter((wedding) => Boolean(wedding.weddingDate) && wedding.weddingDate! > todayIso());
  const primary = isVendor
    ? (datedUpcoming.find((wedding) => !wedding.isDemo) ?? datedUpcoming[0] ?? upcoming.find((wedding) => !wedding.isDemo) ?? upcoming[0] ?? past[0] ?? null)
    : coupleWedding;
  const countdown = primary?.wedding_date ? daysUntil(primary.wedding_date, todayIso()) : null;
  const supabase = await createClient();

  const pendingQuotes =
    !isVendor && primary
      ? ((await supabase.from("quotes").select("id").eq("wedding_id", primary.id).eq("status", "sent")).data ?? []).length
      : 0;

  if (!isVendor && primary) {
    return (
      <CoupleHomeScreen
        weddingId={primary.id}
        partnerOne={primary.partner_one_name}
        partnerTwo={primary.partner_two_name}
        weddingDate={primary.wedding_date}
        venueName={primary.venue_name}
        pendingQuotes={pendingQuotes}
      />
    );
  }

  if (isVendor) {
    const ids = weddings.filter((wedding) => !wedding.is_demo).map((wedding) => wedding.id);
    const [{ data: quotes }, { data: invoices }, { data: payments }, { data: leads }] = await Promise.all([
      ids.length ? supabase.from("quotes").select("id, status").in("wedding_id", ids) : Promise.resolve({ data: [] }),
      ids.length ? supabase.from("invoices").select("id, status").in("wedding_id", ids) : Promise.resolve({ data: [] }),
      session.vendor
        ? supabase.from("invoice_payments").select("amount_cents").eq("vendor_id", session.vendor.id)
        : Promise.resolve({ data: [] }),
      session.vendor
        ? supabase.from("leads").select("id, status").eq("vendor_id", session.vendor.id)
        : Promise.resolve({ data: [] }),
    ]);
    const todos =
      (quotes ?? []).filter((quote) => quote.status === "sent").length +
      (invoices ?? []).filter((invoice) => invoice.status !== "paid").length;
    const collected = (payments ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
    const profile = session.vendor ? await loadActivityProfile(session.vendor.id) : null;
    const nature = profile && isUrssafNature(profile.urssafNature) ? profile.urssafNature : "liberal";
    const due = Math.round(urssafContribution(collected / 100, nature).contributionEuros);
    const pendingContent = (leads ?? []).filter((lead) => lead.status === "nouvelle").length;
    const weekend =
      primary && countdown !== null && countdown >= 0 && countdown <= 6
        ? `Ce week-end · ${primary.partner_one_name} & ${primary.partner_two_name} · ${formatWeekday(primary.wedding_date)}`
        : primary
          ? `${primary.partner_one_name} & ${primary.partner_two_name} · ${formatWeekday(primary.wedding_date)}`
          : undefined;
    const brief = session.vendor ? await loadMorningBrief(session.userId, session.vendor.id) : [];
    return (
      <VendorHomeScreen
        name={vendorGreetingName(session.profile.full_name, session.vendor?.business_name)}
        upcomingCount={upcoming.filter((wedding) => !wedding.isDemo).length}
        weddingId={primary?.id ?? null}
        category={session.vendor?.category ?? null}
        nextLabel={primary ? `${primary.partner_one_name} & ${primary.partner_two_name}` : undefined}
        weekendLabel={weekend}
        seasonInfo={countdown !== null && countdown > 0 ? `J-${countdown} · prochain mariage` : "Calendrier"}
        dossierInfo={todos > 0 ? `${todos} chose${todos > 1 ? "s" : ""} à faire` : "À jour"}
        deliveryInfo={`${upcoming.filter((wedding) => !wedding.isDemo).length} en cours`}
        comptaInfo={due > 0 ? `${formatEuros(due * 100)} à déclarer` : "Rien à déclarer"}
        marketingInfo={pendingContent > 0 ? `${pendingContent} contenu${pendingContent > 1 ? "s" : ""} à valider` : "Publications et avis"}
        brief={brief}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8">
      {primary ? (
        <CoupleHero
          days={countdown}
          title={coupleHeroTitle(primary.partner_one_name, primary.partner_two_name)}
          date={formatLongDate(primary.wedding_date)}
          venue={[primary.venue_name, primary.venue_city].filter(Boolean).join(" · ")}
        />
      ) : (
        <header className="mb-8">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Votre mariage</h1>
          <p className="mt-3 max-w-xl text-base text-muted">Créez votre espace, puis invitez vos prestataires.</p>
        </header>
      )}
      {!primary ? <CoupleCreateForm /> : null}
    </div>
  );
}

function CoupleHero({ days, title, date, venue }: { days: number | null; title: string; date: string; venue: string }) {
  const countdown = heroCountdown(days);
  const compact = days === null || days <= 0;
  return (
    <header className="mb-10">
      <p className={`${compact ? "text-5xl sm:text-6xl" : "text-7xl sm:text-8xl"} font-semibold tracking-tight`}>{countdown.figure}</p>
      {countdown.caption ? <p className="mt-2 text-sm text-muted">{countdown.caption}</p> : null}
      <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-base text-muted">{[date, venue].filter(Boolean).join(" · ")}</p>
    </header>
  );
}
