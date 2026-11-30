import type { Metadata } from "next";
import { Bell, Lock } from "lucide-react";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { AppHome } from "@/components/home/app-home";
import { homeApps, homeDetails, type HomeCounts } from "@/lib/domain/home-apps";

export const metadata: Metadata = { title: "Aperçu de l'accueil" };

const weddingId = "00000000-0000-0000-0000-000000000001";

export default function HomePreviewPage() {
  if (process.env.SCREENSHOT_PREVIEWS !== "true") notFound();
  return (
    <div className="fixed inset-0 z-[80] overflow-auto bg-ivory text-ink">
      <div className="md:flex md:min-h-dvh">
        <div className="min-w-0 md:flex-1">
          <header className="sticky top-0 z-30 border-b border-line bg-ivory/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center px-6">
              <Logo />
              <div className="ml-auto flex">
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
                  nextMoment: { title: "Cérémonie", time: "15h00" },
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
            </div>
          </main>
        </div>
      </div>
      <button type="button" aria-label="Assistant VOW" className="vow-fab inline-flex items-center justify-center rounded-full text-lg">
        ✨
      </button>
    </div>
  );
}
