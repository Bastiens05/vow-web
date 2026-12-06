import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHome } from "@/components/home/app-home";
import { VendorGuide } from "@/components/onboarding/guide";
import { CircleBoard, circlePeople } from "@/components/wedding/circle-board";
import { TrialBanner } from "@/components/layout/app-nav";
import { QuoteForm } from "@/components/wedding/ledger-forms";
import { PlanPicker } from "@/app/abonnement/offer";
import { rsvpLabel } from "@/lib/domain/rsvp";
import { DayBoard } from "@/components/wedding/day-board";
import { JourPanel } from "@/components/wedding/jour-panel";
import { PlacesScreen } from "@/components/wedding/places-screen";
import { slicesForTrade } from "@/lib/domain/circle";
import { WeddingDirectory } from "@/components/wedding/wedding-directory";
import { knownPlaces, placeSummary } from "@/lib/domain/known-places";
import { homeApps, nextMoment } from "@/lib/domain/home-apps";
import { showsTradeSlices } from "@/lib/domain/circle";
import type { WeddingCard } from "@/server/data";
import { daysUntil } from "@/lib/domain/next-actions";
import type { SlotView } from "@/server/data";

export const metadata: Metadata = { title: "Aperçu du lot" };

function slot(partial: Partial<SlotView> & Pick<SlotView, "id" | "title" | "startsAt">): SlotView {
  return { place: "", notes: "", sortOrder: 0, createdAt: "", comments: [], assigneeIds: [], ready: false, ...partial };
}

const slots: SlotView[] = [
  slot({ id: "1", title: "Préparatifs", startsAt: "14:00", place: "Suite parentale", assigneeIds: ["a"] }),
  slot({ id: "2", title: "Cérémonie", startsAt: "16:00", place: "Jardin des tilleuls, Léognan", assigneeIds: ["a", "b"] }),
  slot({ id: "3", title: "Dîner", startsAt: "22:30", place: "Orangerie", assigneeIds: ["b"] }),
];

const names = new Map([
  ["a", "Atelier Lumière"],
  ["b", "Traiteur"],
]);

const contacts = [
  { id: "a", name: "Atelier Lumière", trade: "Photographe", phone: "+33600000001" },
  { id: "b", name: "Table & Vin", trade: "Traiteur", phone: "+33600000002" },
  { id: "c", name: "Studio Nord", trade: "DJ / Musicien", phone: "" },
  { id: "d", name: "Mairie de Léognan", trade: "Officiant", phone: "+33556000000" },
];

export default async function LotPreview({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const vue = (await searchParams).vue ?? "deroule";
  if (vue === "abonnement") {
    return (
      <div className="min-h-dvh bg-ivory px-5 py-8 text-ink">
        <h1 className="text-4xl font-semibold tracking-tight">Les formules.</h1>
        <p className="mt-3 max-w-xl text-base leading-7 text-muted">Pro à 19 €/mois ou 190 €/an. Équipe à 39 €/mois. Les couples restent gratuits, sans commission.</p>
        <p className="mt-4 text-sm">Fin de l&apos;essai Pro : 19 décembre 2026. Aucune carte n&apos;est demandée avant.</p>
        <div className="mt-8">
          <PlanPicker current="essentiel" comped={false} />
        </div>
      </div>
    );
  }
  if (vue === "essai") {
    return (
      <div className="min-h-dvh bg-ivory text-ink">
        <header className="border-b border-line bg-ivory px-3 pt-3">
          <TrialBanner days={9} />
        </header>
        <main className="px-4 py-6">
          <p className="text-sm text-muted">Espace prestataire</p>
          <h1 className="mt-1 text-3xl font-medium">Atelier Lumière</h1>
        </main>
        <Dock active="Accueil" />
      </div>
    );
  }
  if (vue === "devis") {
    return (
      <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
        <h1 className="text-3xl font-medium">Devis et factures</h1>
        <div className="mt-4 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px)+2.5rem)]">
          <QuoteForm weddingId="00000000-0000-4000-8000-000000000001" />
        </div>
        <Dock active="Accueil" />
      </div>
    );
  }
  if (vue === "invites") {
    const guests = [
      { name: "Léa Martin", rsvp: "present" as const },
      { name: "Hugo Bernard", rsvp: "absent" as const },
      { name: "Camille Roux", rsvp: "attente" as const },
    ];
    return (
      <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
        <h1 className="text-4xl font-medium">Invités</h1>
        <p className="mt-1 text-sm text-muted">3 invités · 1 présent · 1 absent · 1 en attente.</p>
        <ul className="mt-4 grid gap-2">
          {guests.map((guest) => (
            <li key={guest.name} className="rounded-2xl border border-line bg-paper px-3 py-3 text-sm">
              <p className="font-medium">{guest.name}</p>
              <p className="mt-1">{rsvpLabel(guest.rsvp)}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (vue === "guide" || vue === "metiers") {
    return (
      <VendorGuide
        initial="metier"
        category="photographer"
        businessName="Atelier Lumière"
        city="Bordeaux"
        zone=""
        price=""
        email=""
        phone=""
        website=""
        instagram=""
        slug="atelier-lumiere"
      />
    );
  }
  if (vue === "profil") {
    return (
      <div className="min-h-dvh bg-ivory pb-24 text-ink">
        <div className="mx-auto w-full max-w-6xl px-4 pb-4 pt-4">
          <nav aria-label="Réglages" className="flex flex-wrap gap-2">
            <span className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm">Profil</span>
            <span className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-medium text-ivory">Ma vitrine</span>
            <span className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm">Abonnement</span>
          </nav>
          <header className="mt-5">
            <p className="text-sm text-muted">Vitrine</p>
            <h1 className="mt-1 text-3xl font-medium">Votre page publique</h1>
          </header>
          <section className="mt-5 rounded-3xl border border-line px-5 py-4">
            <p className="text-sm text-muted">Profil complet à 29 %</p>
            <h2 className="mt-1 text-2xl font-medium">Ajoutez votre logo</h2>
            <span className="mt-3 inline-flex min-h-12 items-center rounded-full bg-ink px-5 text-ivory">Ajouter le logo</span>
          </section>
          {["Identité", "Zone", "Photos", "Tarifs", "Contact", "Infos avancées"].map((title) => (
            <div key={title} className="flex min-h-12 items-center justify-between border-b border-line text-lg">
              <span>{title}</span>
              {title === "Identité" || title === "Zone" ? <span className="text-[#3dd68c]">✓</span> : null}
            </div>
          ))}
        </div>
        <Dock active="Profil" />
      </div>
    );
  }
  if (vue === "fiche-lieu") {
    const line = placeSummary(
      knownPlaces({
        ceremony: "12 rue de l'Orangerie, Léognan",
        reception: "Château de la Louvière, Léognan",
      }),
    );
    const wedding = {
      id: "apercu",
      created_by: "apercu",
      partner_one_name: "Léa",
      partner_one_last_name: "Martin",
      partner_two_name: "Hugo",
      partner_two_last_name: "Bernard",
      wedding_date: "2027-06-19",
      venue_name: "",
      venue_city: "",
      is_demo: false,
      couple_preview: false,
      reminders_enabled: true,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      memberRole: "vendor",
      coupleJoined: true,
    } satisfies WeddingCard;
    return (
      <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
        <WeddingDirectory weddings={[wedding]} places={{ apercu: line }} />
      </div>
    );
  }
  if (vue === "cercle-vendor") {
    return (
      <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
        <p className="text-sm text-muted">Espace prestataire</p>
        <h1 className="mt-1 text-3xl font-medium">Cercle</h1>
        {showsTradeSlices("vendor") ? (
          <section className="mt-6">
            <h2 className="text-sm uppercase tracking-[0.16em] text-muted">Utile à votre métier</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {slicesForTrade("photographer").map((slice) => (
                <li key={slice} className="rounded-full border border-line px-3 py-2 text-sm">{slice}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }
  if (vue === "fiche") {
    const apps = homeApps({ role: "vendor", category: "photographer", weddingId: "apercu" });
    return (
      <div className="min-h-dvh bg-ivory px-4 pb-28 pt-6 text-ink">
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted">samedi 19 juin 2027</p>
        <h1 className="mt-2 text-4xl font-medium">Léa & Hugo</h1>
        <p className="mt-2 text-sm text-muted">Château de la Louvière · Léognan</p>
        <p className="mt-3 text-sm">Espace prestataire · Photographe</p>
        <Link href="/mariage/apercu/messages" className="mt-4 inline-flex min-h-12 items-center rounded-full border border-line px-5">
          Message au couple
        </Link>
        <section className="mt-6 rounded-3xl border border-line px-5 py-5">
          <p className="text-sm text-muted">Ce qu&apos;il reste à faire</p>
          <h2 className="mt-2 text-2xl">Poser le déroulé</h2>
          <Link href="/apercu/lot?vue=deroule" className="mt-4 inline-flex min-h-12 items-center rounded-[12px] bg-ink px-5 text-ivory">
            Poser le déroulé
          </Link>
          <Link href="/apercu/lot?vue=jour-couple" className="mt-2 inline-flex min-h-12 items-center rounded-[12px] border border-line px-5">
            Mode Jour J
          </Link>
        </section>
        <Link href="/mariage/apercu/inviter" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink text-ivory">
          Inviter le couple
        </Link>
        <div className="mt-6">
          <AppHome
            weddingId="apercu"
            days={8}
            next={null}
            weather={null}
            apps={apps}
            quick={{
              nextMoment: nextMoment([{ title: "Dîner", startsAt: "22:30" }], 8 * 60, {
                daysUntil: 8,
                weddingDate: "2027-06-19",
              }),
              reply: null,
              shot: null,
              guest: null,
              tables: [],
              document: null,
              canAddGuest: false,
              canSeat: false,
              canToggleShot: false,
            }}
          />
        </div>
        <Dock active="Accueil" />
      </div>
    );
  }
  if (vue === "lieux") {
    return (
      <div className="min-h-dvh bg-ivory text-ink">
        <PlacesScreen
          mapPlaces={[{ label: "Réception", address: "Château de la Louvière, Léognan" }]}
          weddingId="apercu"
          stored={[]}
          extras={["Château de la Louvière, Léognan"]}
          canEdit={false}
          pending={false}
          facts={{}}
          phones={{ one: "", two: "" }}
          notes=""
        />
      </div>
    );
  }
  if (vue === "cercle") {
    return (
      <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
        <h1 className="text-3xl font-medium">Cercle</h1>
        <p className="mt-2 text-sm text-muted">Le couple au centre. Chaque prestataire ouvre son espace privé.</p>
        <div className="mt-4">
          <CircleBoard
            weddingId="apercu"
            coupleName="Léa & Hugo"
            people={circlePeople("apercu", [
              { userId: "b", name: "Table & Vin", category: "caterer" },
              { userId: "c", name: "Studio Nord", category: "dj" },
              { userId: "d", name: "Maison Hortense", category: "florist" },
            ])}
          />
        </div>
        <ul className="mt-4 grid gap-3">
          <li className="rounded-2xl border border-line px-3 py-3 text-left">
            <span className="block">Table &amp; Vin</span>
            <span className="text-sm text-muted">Traiteur</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.12em] text-muted">À jour</span>
            <p className="mt-3 text-sm">Ce que voit ce prestataire</p>
            <ul className="mt-1 grid gap-1 text-left text-sm text-muted">
              {slicesForTrade("caterer").map((slice) => (
                <li key={slice}>{slice}</li>
              ))}
            </ul>
            <span className="mt-2 inline-flex min-h-11 items-center rounded-[12px] border border-line px-3 text-sm">Retirer</span>
          </li>
          <li className="rounded-2xl border border-line px-3 py-3">
            <span className="block">Mairie de Léognan</span>
            <span className="text-sm text-muted">Officiant</span>
            <a className="mt-1 block text-sm underline" href="tel:+33556000000">05 56 00 00 00</a>
            <p className="mt-1 text-sm text-muted">Contact seulement. Aucune info du mariage ne lui est transmise.</p>
          </li>
          <li className="rounded-2xl border border-line px-3 py-3">
            <span className="block">Atelier Lumière</span>
            <span className="text-sm text-muted">Photographe</span>
            <span className="mt-1 block text-xs uppercase tracking-[0.12em] text-muted">Pas encore confirmé</span>
          </li>
        </ul>
        <section className="mt-6">
          <h2 className="text-lg font-medium">Régimes partagés</h2>
          <p className="mt-2 text-sm text-muted">Totaux seulement, après accord du couple. Aucun nom.</p>
          <p className="mt-2 text-base">8 végétariens, 2 sans gluten</p>
        </section>
      </div>
    );
  }
  if (vue === "jour-couple" || vue === "jour-vendor") {
    const couple = vue === "jour-couple";
    return (
      <JourPanel
        audience={couple ? "Espace mariés" : "Espace prestataire"}
        backHref="/apercu/lot?vue=fiche"
        slots={slots}
        names={names}
        daysLeft={daysUntil("2027-06-19", "2026-12-05")}
        nowMinutes={0}
        contacts={contacts}
        venue="Château de la Louvière, Léognan"
        messageHref="/apercu/lot?vue=fiche"
        messageLabel={couple ? "Écrire un message" : "Message au couple"}
      />
    );
  }
  return (
    <div className="min-h-dvh bg-ivory px-4 py-6 text-ink">
      <p className="text-sm text-muted">Déroulé éditable</p>
      <h1 className="mt-1 text-3xl font-medium">Léa & Hugo</h1>
      <div className="mt-4">
        <DayBoard
          weddingId="apercu"
          slots={slots}
          canControl
          userId="couple"
          daysLeft={daysUntil("2027-06-19", "2026-12-05")}
          city="Léognan"
          addresses={[{ label: "Réception", address: "12 rue de l'Orangerie, 33850 Léognan" }]}
          vendors={[{ userId: "a", fullName: "Atelier Lumière" }, { userId: "b", fullName: "Traiteur" }]}
        />
      </div>
    </div>
  );
}

function Dock({ active }: { active: string }) {
  return (
    <nav
      aria-label="Navigation"
      data-vow-tabbar=""
      className="fixed inset-x-0 bottom-0 z-[70] flex border-t border-line bg-ivory px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-muted"
    >
      {["Accueil", "Messages", "Profil"].map((label) => (
        <span key={label} className={`flex min-h-12 flex-1 items-center justify-center text-xs ${label === active ? "text-accent" : ""}`}>
          {label}
        </span>
      ))}
    </nav>
  );
}
