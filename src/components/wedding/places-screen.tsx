"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DayMap, type MapPlace } from "@/components/wedding/day-map";
import { PracticalJourney } from "@/components/wedding/practical-journey";
import { WeddingPlaces } from "@/components/wedding/wedding-places";
import type { ProfileFacts } from "@/lib/domain/profile";
import type { WeddingPlace } from "@/server/actions/places";

const REST = 400;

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
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; height: number } | null>(null);
  const heightRef = useRef(REST);
  const [height, setHeight] = useState(REST);

  function setSheet(next: number) {
    heightRef.current = next;
    setHeight(next);
  }

  function limits() {
    const container = frame.current?.clientHeight ?? 640;
    const rest = Math.min(REST, Math.round(container * 0.62));
    const expanded = Math.max(rest, container - 72);
    return { rest, expanded };
  }

  function onHandleDown(event: ReactPointerEvent<HTMLButtonElement>) {
    drag.current = { y: event.clientY, height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onHandleMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current) return;
    const { rest, expanded } = limits();
    const next = current.height + (current.y - event.clientY);
    setSheet(Math.min(expanded, Math.max(Math.round(rest * 0.72), next)));
  }

  function onHandleUp() {
    if (!drag.current) return;
    drag.current = null;
    const { rest, expanded } = limits();
    setSheet(heightRef.current > (rest + expanded) / 2 ? expanded : rest);
  }

  return (
    <div ref={frame} className="relative -mx-4 -mb-4 -mt-4 h-[calc(100dvh-3.25rem-var(--vow-tab-clearance))] overflow-hidden sm:-mx-6 sm:-mb-8 sm:-mt-8 lg:-mb-10 lg:-mt-10 md:h-[calc(100dvh-8rem)]">
      <div className="absolute inset-0">
        <DayMap places={mapPlaces} fill />
        {canEdit ? (
          <button
            type="button"
            className="absolute left-5 top-5 z-10 inline-flex min-h-11 items-center rounded-full border border-[rgba(245,241,234,0.28)] bg-[#0A0A0A] px-4 text-sm font-medium text-[#F5F1EA]"
            onClick={() => setAdding(true)}
          >
            Ajouter un lieu
          </button>
        ) : null}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-3xl border border-[rgba(245,241,234,0.2)] bg-[#0A0A0A] text-[#F5F1EA] shadow-[0_-12px_40px_rgba(0,0,0,0.4)]"
        style={{ height }}
      >
        <button
          type="button"
          aria-label={height > REST ? "Réduire la feuille" : "Agrandir la feuille"}
          className="flex w-full shrink-0 touch-none justify-center pb-2 pt-3"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
        >
          <span className="h-1 w-10 rounded-full bg-line" />
        </button>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
          style={{ paddingBottom: "calc(var(--vow-tab-height) + env(safe-area-inset-bottom, 0px) + 16px)" }}
        >
          <WeddingPlaces weddingId={weddingId} places={stored} extras={extras} canEdit={canEdit} pending={pending} />
          {extra}
        </div>
      </div>
      {adding
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-end bg-black/40">
              <div role="dialog" aria-label="Ajouter un lieu" className="max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl bg-[#0A0A0A] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 text-[#F5F1EA]">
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
