import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DayFrieze } from "@/components/wedding/day-frieze";
import { VendorGuide } from "@/components/onboarding/guide";
import type { SlotView } from "@/server/data";

export const metadata: Metadata = { title: "Aperçu du lot" };

function slot(partial: Partial<SlotView> & Pick<SlotView, "id" | "title" | "startsAt">): SlotView {
  return { place: "", notes: "", sortOrder: 0, createdAt: "", comments: [], assigneeIds: [], ready: false, ...partial };
}

const slots: SlotView[] = [
  slot({ id: "1", title: "Préparatifs", startsAt: "14:00", place: "Suite parentale", assigneeIds: ["a"] }),
  slot({ id: "2", title: "Cérémonie", startsAt: "16:00", place: "Jardin des tilleuls, Léognan", assigneeIds: ["a", "b"] }),
  slot({ id: "3", title: "Dîner", startsAt: "20:00", place: "Salle des chênes", assigneeIds: ["b"] }),
];

export default async function LotPreview({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const vue = (await searchParams).vue ?? "deroule";
  if (vue === "guide") {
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
      <div className="min-h-dvh bg-[#f7f3ec] px-4 py-8 text-[#1c1b19]">
        <p className="text-sm text-[#3e3933]">Profil complet à 29 %</p>
        <h2 className="mt-2 text-2xl font-semibold">Ajoutez votre logo</h2>
        <a className="mt-4 inline-flex min-h-12 items-center rounded-full bg-[#1c1b19] px-5 text-[#f7f3ec]" href="/bienvenue?etape=photos">Ajouter le logo</a>
        {["Identité", "Zone", "Photos", "Tarifs", "Contact", "Infos avancées"].map((title) => (
          <div key={title} className="flex min-h-14 items-center justify-between border-b border-[#8a7350]/20 text-lg">
            <span>{title}</span>
            {title === "Identité" || title === "Zone" ? <span className="text-[#1f7a4d]">✓</span> : null}
          </div>
        ))}
      </div>
    );
  }
  if (vue === "fiche") {
    return (
      <div className="min-h-dvh bg-[#f7f3ec] px-4 py-8 text-[#1c1b19]">
        <p className="text-[11px] uppercase tracking-[0.22em]">samedi 19 juin 2027</p>
        <h1 className="mt-2 text-4xl font-semibold">Léa & Hugo</h1>
        <p className="mt-2 text-sm">Château de la Louvière · Léognan</p>
        <p className="mt-3 text-sm font-medium">Espace prestataire · Photographe</p>
        <a className="mt-4 inline-flex min-h-12 items-center rounded-full border border-[#1c1b19] px-5" href="/mariage/1/messages">Message au couple</a>
        <section className="mt-6 rounded-3xl bg-[#0A0A0A] px-5 py-5 text-[#F5F1EA]">
          <p className="text-sm text-[#d4cdc2]">Ce qu&apos;il reste à faire</p>
          <h2 className="mt-2 text-2xl">Poser le déroulé</h2>
          <a className="mt-4 inline-flex min-h-12 items-center rounded-full border border-[rgba(245,241,234,0.35)] px-5" href="/mariage/1/jour-j">Mode Jour J</a>
        </section>
      </div>
    );
  }
  if (vue === "lieux") {
    return (
      <div className="relative min-h-dvh bg-[#121110] text-[#F5F1EA]">
        <p className="px-5 pt-16 text-sm text-[#d4cdc2]">Recherche du lieu…</p>
        <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border border-[rgba(245,241,234,0.2)] bg-[#0A0A0A] px-5 py-5">
          <h2 className="text-lg">Lieux</h2>
          <p className="mt-2 text-sm text-[#d4cdc2]">Château de la Louvière, Léognan</p>
          <a className="mt-3 inline-flex min-h-11 items-center underline" href="https://maps.apple.com">Itinéraire</a>
        </div>
      </div>
    );
  }
  const vendor = vue === "jour-vendor";
  return (
    <div className="min-h-dvh bg-[#0A0A0A] px-5 py-6 text-[#F5F1EA]">
      <p className="text-sm text-[#d4cdc2]">{vendor ? "Espace prestataire" : "Espace mariés"}</p>
      <a className="mt-2 inline-flex min-h-11 items-center text-sm underline" href="/mariage/1?prep=1">Retour à la préparation</a>
      <div className="mt-4">
        <DayFrieze
          slots={vue === "vide" ? [] : slots}
          names={new Map([["a", "Atelier Lumière"], ["b", "Traiteur"]])}
          weddingDay={false}
          nowMinutes={0}
          daysLeft={67}
          canAdd={!vendor}
        />
      </div>
      <a className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#F5F1EA] px-5 text-[#0A0A0A]" href="tel:+33600000000">Appeler</a>
    </div>
  );
}
