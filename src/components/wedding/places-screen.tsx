"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DayMap, type MapPlace } from "@/components/wedding/day-map";
import { PracticalJourney } from "@/components/wedding/practical-journey";
import { WeddingPlaces } from "@/components/wedding/wedding-places";
import type { ProfileFacts } from "@/lib/domain/profile";
import type { WeddingPlace } from "@/server/actions/places";

export function PlacesScreen({
  mapPlaces,
  weddingId,
  stored,
  extras,
  canEdit,
  pending,
  facts,
  phones,
  notes,
  extra,
}: {
  mapPlaces: MapPlace[];
  weddingId: string;
  stored: WeddingPlace[];
  extras: string[];
  canEdit: boolean;
  pending: boolean;
  facts: ProfileFacts;
  phones: { one: string; two: string };
  notes: string;
  extra?: ReactNode;
}) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="relative -mx-4 flex h-[calc(100dvh-3.5rem-var(--vow-tab-clearance))] min-h-[28rem] flex-col overflow-hidden sm:-mx-6 md:mx-0 md:h-[calc(100dvh-8rem)]">
      <div className="relative min-h-0 flex-1">
        <DayMap places={mapPlaces} fill />
        {canEdit ? (
          <button
            type="button"
            className="absolute left-4 top-4 z-10 inline-flex min-h-11 items-center rounded-full border border-line bg-[#f7f3ec] px-4 text-sm font-medium text-ink shadow-[0_4px_14px_rgba(28,27,25,0.08)]"
            onClick={() => setAdding(true)}
          >
            Ajouter un lieu
          </button>
        ) : null}
      </div>
      <div className="max-h-[46%] shrink-0 overflow-y-auto rounded-t-3xl border border-line bg-[#f7f3ec] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_40px_rgba(28,27,25,0.12)]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        <WeddingPlaces weddingId={weddingId} places={stored} extras={extras} canEdit={canEdit} pending={pending} />
        {extra}
      </div>
      {adding
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-end bg-black/40">
              <div role="dialog" aria-label="Ajouter un lieu" className="max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f7f3ec] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">Ajouter un lieu</h2>
                  <button type="button" className="min-h-11 rounded-full px-3 text-sm" onClick={() => setAdding(false)}>
                    Fermer
                  </button>
                </div>
                <PracticalJourney weddingId={weddingId} facts={facts} phones={phones} notes={notes} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
