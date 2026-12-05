import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DayBoard } from "@/components/wedding/day-board";
import type { SlotView } from "@/server/data";

export const metadata: Metadata = { title: "Aperçu du déroulé" };

const weddingId = "00000000-0000-0000-0000-000000000001";

function slot(partial: Partial<SlotView> & Pick<SlotView, "id" | "title" | "startsAt">): SlotView {
  return {
    place: "",
    notes: "",
    sortOrder: 0,
    createdAt: "",
    comments: [],
    assigneeIds: [],
    ready: false,
    ...partial,
  };
}

const sample: SlotView[] = [
  slot({ id: "1", title: "Préparatifs", startsAt: "14:00", place: "Suite parentale", assigneeIds: ["a"] }),
  slot({ id: "2", title: "Cérémonie", startsAt: "16:00", place: "Jardin des tilleuls", assigneeIds: ["a", "b"] }),
  slot({ id: "3", title: "Dîner", startsAt: "20:00", place: "Salle des chênes", assigneeIds: ["b"] }),
];

export default async function DeroulePreview({ searchParams }: { searchParams: Promise<{ vide?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const empty = (await searchParams).vide === "1";
  return (
    <div className="min-h-dvh bg-[#0A0A0A] px-4 py-6 text-[#F5F1EA]">
      <DayBoard
        weddingId={weddingId}
        slots={empty ? [] : sample}
        canControl
        userId="a"
        vendors={[
          { userId: "a", fullName: "Atelier Lumière" },
          { userId: "b", fullName: "Traiteur" },
        ]}
      />
    </div>
  );
}
