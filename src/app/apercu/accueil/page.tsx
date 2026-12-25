import type { Metadata } from "next";
import { Bell, Lock, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { AppHome } from "@/components/home/app-home";
import { ButtonLink } from "@/components/ui/button";
import { WeddingDirectory } from "@/components/wedding/wedding-directory";
import { homeApps, homeDetails, nextMoment, type HomeCounts } from "@/lib/domain/home-apps";
import type { WeddingCard } from "@/server/data";

export const metadata: Metadata = { title: "Aperçu de l'accueil" };

const weddingId = "00000000-0000-0000-0000-000000000001";

const sampleWedding = {
  id: weddingId,
  created_by: weddingId,
  partner_one_name: "Léa",
  partner_one_last_name: "Martin",
  partner_two_name: "Hugo",
  partner_two_last_name: "Bernard",
  wedding_date: "2027-06-19",
  venue_name: "Domaine des Ormes",
  venue_city: "Bordeaux",
  is_demo: false,
  couple_preview: false,
  reminders_enabled: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  memberRole: "vendor",
  coupleJoined: true,
} satisfies WeddingCard;

export default async function HomePreviewPage({ searchParams }: { searchParams: Promise<{ espace?: string }> }) {
  if (process.env.SCREENSHOT_PREVIEWS !== "true") notFound();
  const vendor = (await searchParams).espace === "prestataire";
  return (
    <div className="fixed inset-0 z-[80] overflow-auto bg-ivory text-ink">
      <div className="md:flex md:min-h-dvh">
        <div className="min-w-0 md:flex-1">
          <header data-vow-appbar="" className="sticky top-0 z-[60] border-b border-line bg-[#f7f3ec] px-3 pr-28 md:px-6 md:pr-6">
            <div className="mx-auto flex h-12 w-full max-w-[1200px] items-center gap-2 md:h-16">
              <Logo />
              <p className="ml-auto min-w-0 truncate text-right text-[11px] leading-none text-muted md:hidden">
                {vendor ? "Atelier Lumière" : "Léa & Hugo"}
              </p>
              <div className="ml-auto hidden md:flex">
                <span className="inline-flex h-10 w-10 items-center justify-center text-ink" aria-label="Coffre">
                  <Lock className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                </span>
                <button type="button" className="inline-flex h-10 w-10 items-center justify-center text-ink" aria-label="Nouveautés">
                  <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                </button>
              </div>
            </div>
          </header>
          <main className="vow-tab-clearance">
            <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10">
              {vendor ? <VendorPreview /> : <CouplePreview />}
            </div>
          </main>
        </div>
      </div>
      <button type="button" aria-label="Assistant Ringlink" className="vow-fab inline-flex items-center justify-center rounded-full text-lg">
        ✨
      </button>
    </div>
  );
}

function CouplePreview() {
  return (
    <AppHome
      weddingId={weddingId}
      days={13}
      next={{ label: "Ouvrir le Jour J", href: `/mariage/${weddingId}/jour` }}
      weather="16° · nuages"
      apps={homeApps({
        role: "couple",
        category: null,
        weddingId,
        details: homeDetails({
          guests: 10,
          tables: 3,
          diets: 4,
          budgetCents: 0,
          tasks: 0,
          steps: 5,
          songs: 0,
          places: 2,
          documents: 1,
          questions: 0,
          shots: 0,
          beauty: 0,
          unread: 2,
          vendors: 6,
        } satisfies HomeCounts),
      })}
      quick={{
        nextMoment: nextMoment([{ title: "Dîner", startsAt: "22:30" }], 8 * 60, {
          daysUntil: 8,
          weddingDate: "2027-06-19",
        }),
        reply: null,
        shot: { id: "prise", title: "Entrée des mariés" },
        guest: null,
        tables: [],
        document: null,
        canAddGuest: true,
        canSeat: true,
        canToggleShot: true,
      }}
    />
  );
}

function VendorPreview() {
  return (
    <div>
      <header className="mb-7 max-w-2xl">
        <p className="text-sm font-medium text-accent">Espace prestataire · Photographe</p>
        <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-ink">Atelier Lumière</h1>
        <p className="mt-3 text-base leading-7 text-ink">Vos mariages et votre vitrine. Le jour J, le couple tient les horaires.</p>
      </header>
      <div className="mb-8 grid grid-cols-2 gap-2">
        <ButtonLink href="/espace/mariages/nouveau" className="w-full max-sm:h-auto max-sm:min-h-[3.35rem] max-sm:flex-col max-sm:px-2.5 max-sm:py-2 max-sm:text-center max-sm:text-sm">
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Nouveau mariage
        </ButtonLink>
        <ButtonLink href="/messages" variant="secondary" className="w-full max-sm:h-auto max-sm:min-h-[3.35rem] max-sm:px-2.5 max-sm:py-2 max-sm:text-center max-sm:text-sm">
          Envoyer un message
        </ButtonLink>
      </div>
      <WeddingDirectory
        weddings={[{ ...sampleWedding, venue_name: "", venue_city: "" }]}
        upcomingTitle="Prochains mariages"
        places={{ [weddingId]: "12 rue de l'Orangerie, Léognan · Château de la Louvière, Léognan" }}
      />
    </div>
  );
}
