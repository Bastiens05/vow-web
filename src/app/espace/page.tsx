import type { Metadata } from "next";
import Link from "next/link";
import { CoupleHomeScreen } from "@/components/wedding/couple-home-screen";
import { VendorHomeScreen } from "@/components/wedding/vendor-home-screen";
import { CoupleCreateForm } from "@/components/account/couple-create-form";
import { coupleNextActions, daysUntil, heroCountdown } from "@/lib/domain/next-actions";
import { AddVendorInvite } from "@/components/wedding/invite-block";
import { VendorBubbles } from "@/components/wedding/vendor-bubbles";
import { publicObjectUrl } from "@/lib/storage";
import { coupleChecklist, dedupeTasks } from "@/lib/domain/checklist";
import { compareWeddingTimes, parisClockMinutes, selectLiveStep } from "@/lib/domain/day";
import { coupleHeroTitle, formatLongDate, formatSlotTime, todayIso } from "@/lib/domain/format";
import { partitionWeddings, preferredCoupleWedding } from "@/lib/domain/access";
import { threadHasUnread } from "@/lib/domain/message-reads";
import { type VendorTodo } from "@/lib/domain/vendor-home";
import { createClient } from "@/lib/supabase/server";
import { getCoupleFocus, listMyWeddings, messageReadIds } from "@/server/data";
import { loadVendorHome } from "@/server/vendor-home";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Accueil" };

export default async function DashboardPage() {
  const session = await requireSession();
  const weddings = await listMyWeddings(session.userId);
  const { upcoming, past } = partitionWeddings(
    weddings.map((wedding) => ({ ...wedding, weddingDate: wedding.wedding_date, isDemo: wedding.is_demo })),
    todayIso(),
  );
  const isVendor = session.profile.role === "vendor";
  const coupleWedding = preferredCoupleWedding(weddings, session.userId);
  const primary = isVendor
    ? (upcoming.find((wedding) => !wedding.isDemo) ?? upcoming[0] ?? past[0] ?? null)
    : coupleWedding;
  const focus = !isVendor && primary ? await getCoupleFocus(primary.id) : null;
  const countdown = primary ? daysUntil(primary.wedding_date, todayIso()) : null;
  const actions = focus && primary ? coupleNextActions({ weddingId: primary.id, ...focus }) : [];
  const name = isVendor ? session.vendor?.business_name || session.profile.full_name : session.profile.full_name;
  const home = isVendor && session.vendor
    ? await loadVendorHome({
        userId: session.userId,
        vendorId: session.vendor.id,
        weddings,
        today: todayIso(),
      })
    : { todos: [] as VendorTodo[], steps: {} };
  const supabase = await createClient();

  const pendingQuotes =
    !isVendor && primary
      ? ((await supabase.from("quotes").select("id").eq("wedding_id", primary.id).eq("status", "sent")).data ?? []).length
      : 0;

  if (!isVendor && primary) {
    return (
      <>
        <CoupleHomeScreen
          weddingId={primary.id}
          partnerOne={primary.partner_one_name}
          partnerTwo={primary.partner_two_name}
          weddingDate={primary.wedding_date}
          venueName={primary.venue_name}
          pendingQuotes={pendingQuotes}
        />
        <div className="rl-couple-extra">
          <CoupleHome
            weddingId={primary.id}
            userId={session.userId}
            days={countdown}
            focus={focus}
            extra={actions.filter((action) => !["practical", "photos", "groups", "guests"].includes(action.id))}
          />
        </div>
      </>
    );
  }

  if (isVendor) {
    const pendingVendorQuotes = home.todos.filter((item) => item.id.startsWith("quotes")).length;
    return (
      <VendorHomeScreen
        name={session.profile.full_name?.split(" ")[0] || name || "vous"}
        upcomingCount={upcoming.filter((wedding) => !wedding.isDemo).length}
        quoteDetail={pendingVendorQuotes <= 0 ? "Aucun devis en attente" : pendingVendorQuotes === 1 ? "1 devis à valider" : `${pendingVendorQuotes} devis à valider`}
        weddingId={primary?.id ?? null}
        category={session.vendor?.category ?? null}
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

async function CoupleHome({
  weddingId,
  userId,
  days,
  focus,
  extra,
}: {
  weddingId: string;
  userId: string;
  days: number | null;
  focus: Awaited<ReturnType<typeof getCoupleFocus>> | null;
  extra: { id: string; label: string; href: string; done?: boolean }[];
}) {
  const supabase = await createClient();
  const [{ data: notes }, { data: slots }, { data: directory }, { data: vault }] = await Promise.all([
    supabase.from("messages").select("id, author_id, body, created_at, vendor_user_id").eq("wedding_id", weddingId).order("created_at", { ascending: false }).limit(40),
    supabase.from("timeline_slots").select("title, starts_at, place, sort_order").eq("wedding_id", weddingId),
    supabase.rpc("wedding_directory", { p_wedding_id: weddingId }),
    supabase.from("vault_items").select("id").eq("wedding_id", weddingId).limit(1),
  ]);
  const vendors = (directory ?? []).filter((person) => person.member_role === "vendor");
  const { data: logoRows } = vendors.length
    ? await supabase.from("vendor_profiles").select("user_id, logo_path").in("user_id", vendors.map((person) => person.user_id))
    : { data: [] as { user_id: string; logo_path: string | null }[] };
  const logos = new Map((logoRows ?? []).map((row) => [row.user_id, row.logo_path ? publicObjectUrl("vendor-media", row.logo_path) : null]));
  const photo =
    vendors.find((person) => person.category === "photographer") ??
    vendors.find((person) => person.category === "videographer") ??
    vendors.find((person) => person.category === "planner");
  const caterer =
    vendors.find((person) => person.category === "caterer") ??
    vendors.find((person) => person.category === "venue") ??
    vendors.find((person) => person.category === "planner");
  const tasks = dedupeTasks([
    ...coupleChecklist({
      weddingId,
      hasPractical: Boolean(focus?.hasPractical),
      needsPhotos: Boolean(focus?.needsPhotos),
      hasPhotos: Boolean(focus?.hasPhotos),
      photoVendorId: photo?.user_id ?? null,
      needsGuests: Boolean(focus?.needsGuests),
      hasGuests: Boolean(focus?.hasGuests),
      guestVendorId: caterer?.user_id ?? null,
      hasTimeline: Boolean(focus?.hasTimeline),
      pendingSignature: Boolean(focus?.pendingSignature),
      hasVault: (vault ?? []).length > 0,
    }),
    ...extra.map((item) => ({ ...item, done: item.done ?? false })),
  ]);
  const readIds = await messageReadIds((notes ?? []).map((note) => note.id));
  const byThread = new Map<string, NonNullable<typeof notes>>();
  for (const note of notes ?? []) {
    const key = note.vendor_user_id ?? note.author_id;
    const list = byThread.get(key) ?? [];
    list.push(note);
    byThread.set(key, list);
  }
  const unread = [...byThread.values()].flatMap((list) => {
    const latest = list[0];
    if (!latest) return [];
    const vendorUserId = latest.vendor_user_id ?? latest.author_id;
    const open = readIds
      ? threadHasUnread(
          list.map((note) => ({ id: note.id, authorId: note.author_id, vendorUserId: note.vendor_user_id })),
          vendorUserId,
          userId,
          readIds,
        )
      : latest.author_id !== userId;
    return open ? [latest] : [];
  });
  const ordered = [...(slots ?? [])].sort((a, b) => compareWeddingTimes(a.starts_at, b.starts_at) || a.sort_order - b.sort_order);
  const live = days === 0 ? selectLiveStep(ordered.map((slot) => ({ ...slot, startsAt: slot.starts_at })), parisClockMinutes()) : null;
  return (
    <>
      <section className="mb-8">
        <h2 className="text-sm font-medium text-muted">À faire</h2>
        <ul className="mt-4 grid gap-3">
          {tasks.map((step) => (
            <li key={step.id}>
              <Link href={step.href} className="flex min-h-16 items-center gap-4 rounded-2xl border border-line bg-paper px-4 transition active:scale-[0.99]">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${step.done ? "bg-ok" : "bg-danger"}`} aria-hidden />
                <span className="sr-only">{step.done ? "Fait" : "À faire"}</span>
                <span className="text-base font-medium">{step.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {unread.length > 0 ? (
        <Link href={`/mariage/${weddingId}/messages`} className="mb-8 block min-w-0 overflow-hidden rounded-2xl border border-line bg-paper p-4">
          <p className="text-sm font-medium">Messages non lus</p>
          <p className="mt-2 truncate text-sm text-muted">{unread[0]?.body}</p>
        </Link>
      ) : null}
      {live ? (
        <Link href={`/mariage/${weddingId}/jour`} className="mb-8 block min-w-0 overflow-hidden rounded-2xl border border-line bg-paper p-5">
          <p className="text-sm font-medium">Prochaine étape du Jour J</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight">{formatSlotTime(live.starts_at)}</p>
          <p className="mt-1 truncate text-sm">{live.title}</p>
          {live.place ? <p className="truncate text-sm text-muted">{live.place}</p> : null}
        </Link>
      ) : null}
      <section className="mb-8 min-w-0">
        <h2 className="text-sm font-medium text-muted">Prestataires</h2>
        {vendors.length === 0 ? <p className="mt-3 text-sm text-muted">Aucun prestataire pour l&apos;instant.</p> : null}
        <div className="mt-4">
          <VendorBubbles
            weddingId={weddingId}
            people={vendors.map((person) => ({
              userId: person.user_id,
              businessName: person.business_name,
              fullName: person.full_name,
              category: person.category,
              phone: person.phone,
              email: person.email,
              logoUrl: logos.get(person.user_id) ?? null,
            }))}
          />
        </div>
        <AddVendorInvite weddingId={weddingId} />
      </section>
    </>
  );
}

