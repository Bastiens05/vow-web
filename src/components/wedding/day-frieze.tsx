"use client";

import { compareWeddingTimes, formatFrenchClock, stepPhases } from "@/lib/domain/day";
import { appleDirectionsTo, itineraryTarget, type ItineraryPlace } from "@/lib/domain/maps";
import type { SlotView } from "@/server/data";

export function DayFrieze({
  slots,
  names,
  weddingDay,
  nowMinutes,
  daysLeft,
  canAdd,
  onAdd,
  onEdit,
  city = "",
  places = [],
}: {
  slots: SlotView[];
  names: Map<string, string>;
  weddingDay: boolean;
  nowMinutes: number;
  daysLeft: number | null;
  canAdd: boolean;
  onAdd?: () => void;
  onEdit?: (id: string) => void;
  city?: string;
  places?: readonly ItineraryPlace[];
}) {
  const ordered = [...slots].sort((a, b) => compareWeddingTimes(a.startsAt, b.startsAt));
  const phases = stepPhases(
    ordered.map((slot) => slot.startsAt),
    nowMinutes,
    weddingDay,
  );
  const currentIndex = weddingDay ? phases.findIndex((phase) => phase === "current") : -1;
  const focusIndex = weddingDay ? (currentIndex >= 0 ? currentIndex : phases.findIndex((phase) => phase === "upcoming")) : -1;
  const figure = daysLeft === null ? "Date à confirmer" : daysLeft > 0 ? `J-${daysLeft}` : daysLeft === 0 ? "Aujourd'hui" : "Le jour est passé";
  return (
    <section className="text-ink" aria-label="Déroulé">
      <p className="text-[13px] text-muted">
        {ordered[0] ? `${formatFrenchClock(ordered[0].startsAt)} – ${formatFrenchClock(ordered[ordered.length - 1]?.startsAt ?? ordered[0].startsAt)} · ` : ""}
        {ordered.length} étape{ordered.length > 1 ? "s" : ""}
        {figure ? ` · ${figure}` : ""}
      </p>
      {ordered.length === 0 ? (
        <Empty canAdd={canAdd} onAdd={onAdd} />
      ) : (
        <ol className="relative mt-8">
          <span className="absolute bottom-2 left-[6.25rem] top-2 w-px bg-line" aria-hidden />
          {ordered.map((slot, index) => {
            const label = index === focusIndex ? (currentIndex >= 0 ? "Maintenant" : "Ensuite") : null;
            const people = slot.assigneeIds.map((id) => names.get(id)).filter((name): name is string => Boolean(name));
            return (
              <li key={slot.id} className="relative grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-0 pb-5">
                <p className="pt-3 text-right text-2xl font-normal tabular-nums text-ink">{formatFrenchClock(slot.startsAt.slice(0, 5))}</p>
                <article
                  className={`rounded-2xl border px-4 py-3 ${
                    label ? "border-accent" : "border-line"
                  }`}
                >
                  {label ? <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-accent">{label}</p> : null}
                  <h2 className="text-lg font-medium leading-6">{slot.title}</h2>
                  {slot.place.trim() ? (
                    <PlaceLink label={slot.place.trim()} target={itineraryTarget({ step: slot.place, city, places })} />
                  ) : null}
                  {onEdit ? (
                    <button type="button" className="mt-3 inline-flex min-h-11 items-center text-sm text-muted underline" onClick={() => onEdit(slot.id)}>
                      Modifier
                    </button>
                  ) : null}
                  {people.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {people.map((name) => (
                        <li key={name} className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-sm text-muted">
                          {name}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function Empty({ canAdd, onAdd }: { canAdd: boolean; onAdd?: () => void }) {
  return (
    <div className="mt-8">
      <h2 className="text-2xl font-medium tracking-tight">Le déroulé n&apos;est pas encore écrit</h2>
      <p className="mt-2 max-w-sm text-base leading-6 text-muted">
        {canAdd ? "Ajoutez le premier moment de la journée." : "Proposez un modèle au couple, il pourra l'ajuster."}
      </p>
      {canAdd ? (
        <button
          type="button"
          onClick={onAdd}
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-base text-ivory"
        >
          Ajouter un moment
        </button>
      ) : null}
    </div>
  );
}

export function PlaceLink({
  label,
  query,
  target,
}: {
  label: string;
  query?: string;
  target?: { query: string; point: { latitude: number; longitude: number } | null };
}) {
  const destination = (target?.query ?? query ?? label).trim();
  return (
    <p className="mt-1 text-sm text-muted">
      {label}
      {" · "}
      <a className="inline-flex min-h-11 items-center text-ink underline" href={appleDirectionsTo(destination, target?.point)} target="_blank" rel="noreferrer">
        Itinéraire
      </a>
    </p>
  );
}
