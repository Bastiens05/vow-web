import type { Metadata } from "next";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorHomeScreen } from "@/components/wedding/vendor-home-screen";
import { CoupleCreateForm } from "@/components/account/couple-create-form";
import { daysUntil, heroCountdown } from "@/lib/domain/next-actions";
import { coupleHeroTitle, formatLongDate, todayIso } from "@/lib/domain/format";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";
import { vendorGreetingName } from "@/lib/domain/vendor-space";
import { resolveCoupleWedding } from "@/server/couple-wedding";
import { partitionWeddings } from "@/lib/domain/access";
import { trialPhase } from "@/lib/domain/trial-lifecycle";
import { createClient } from "@/lib/supabase/server";
import { countUnreadAlerts, listMyWeddings } from "@/server/data";
import { requireSession } from "@/server/session";
import { loadVendorDeskHome } from "@/server/vendor-desk";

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
        unread={await countUnreadAlerts(session.userId)}
      />
    );
  }

  if (isVendor) {
    const category = session.vendor?.category && isVendorCategory(session.vendor.category) ? session.vendor.category : null;
    const desk = await loadVendorDeskHome(
      session,
      vendorGreetingName(session.profile.full_name, session.vendor?.business_name),
      category ? categoryLabel(category) : "Prestataire",
    );
    return (
      <VendorHomeScreen
        name={desk.firstName}
        upcomingCount={upcoming.filter((wedding) => !wedding.isDemo).length}
        weddingId={primary?.id ?? null}
        category={category}
        trial={desk.trial}
        unread={desk.unread}
        messagesUnread={desk.messagesUnread}
        dossiersPending={desk.dossiersPending}
        photoSrc={desk.photoSrc}
        photoAlt={desk.photoAlt}
        vendorId={session.vendor?.id ?? null}
        userId={session.userId}
        customHero={desk.customHero}
        writesLocked={
          session.billing
            ? ["readonly", "purged_window"].includes(
                trialPhase({ status: session.billing.status, trialEndsAt: session.billing.trial_ends_at }),
              )
            : false
        }
        brief={desk.brief}
        briefEmpty={desk.briefEmpty}
        deliveryInfo={desk.deliveryDetail}
        comptaInfo={desk.comptaDetail}
        marketingInfo={desk.marketingDetail}
        settingsInfo={desk.settingsDetail}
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
