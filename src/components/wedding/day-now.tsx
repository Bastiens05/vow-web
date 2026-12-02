import { countdownLabel, currentAndNext } from "@/lib/domain/day";
import { formatSlotTime } from "@/lib/domain/format";
import { appleDirectionsTo, googleDirectionsTo } from "@/lib/domain/maps";
import { placeKindLabel, type PlaceKind } from "@/lib/domain/places";

export type DayPlace = {
  label: string;
  kind: PlaceKind;
  latitude: number;
  longitude: number;
};

export type DayMoment = {
  id: string;
  title: string;
  startsAt: string;
  place: string;
};

export function placeForStep(title: string, slotPlace: string, places: DayPlace[]): string {
  const written = slotPlace.trim();
  if (written) return written;
  const kind = stepPlaceKind(title);
  return places.find((place) => place.kind === kind)?.label ?? "";
}

function stepPlaceKind(title: string): PlaceKind | null {
  const value = title.toLowerCase();
  if (value.includes("prépar") || value.includes("prepar")) return "preparation";
  if (value.includes("cérémon") || value.includes("ceremon") || value.includes("photo")) return "ceremony";
  if (value.includes("cocktail") || value.includes("dîner") || value.includes("diner") || value.includes("soirée") || value.includes("soiree") || value.includes("réception") || value.includes("reception")) {
    return "reception";
  }
  return null;
}

export function matchPlace(slotPlace: string, places: DayPlace[]): DayPlace | null {
  const needle = slotPlace.trim().toLowerCase();
  if (needle.length < 3) return null;
  return (
    places.find((place) => {
      const label = place.label.trim().toLowerCase();
      const kind = placeKindLabel(place.kind).toLowerCase();
      return label === needle || kind === needle || label.includes(needle) || needle.includes(label);
    }) ?? null
  );
}

export function Itinerary({
  label,
  latitude,
  longitude,
  light = false,
}: {
  label: string;
  latitude: number;
  longitude: number;
  light?: boolean;
}) {
  const point = { latitude, longitude };
  const className = light
    ? "inline-flex min-h-12 items-center rounded-full bg-white/10 px-4 text-base text-[#f7f3ec]"
    : "inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm";
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <a className={className} href={appleDirectionsTo(label, point)} target="_blank" rel="noreferrer">
        Itinéraire
      </a>
      <a className={className} href={googleDirectionsTo(label, point)} target="_blank" rel="noreferrer">
        Google
      </a>
    </div>
  );
}

export function DayNow({
  slots,
  weddingDay,
  nowMinutes,
  places,
  canControl,
  pendingId,
  onMove,
}: {
  slots: DayMoment[];
  weddingDay: boolean;
  nowMinutes: number;
  places: DayPlace[];
  canControl: boolean;
  pendingId: string | null;
  onMove: (slot: DayMoment, minutes: number) => void;
}) {
  const pair = currentAndNext(slots, nowMinutes, weddingDay);
  const focus = pair.current ?? pair.next;
  if (!focus) return null;
  const writtenPlace = placeForStep(focus.title, focus.place, places);
  const place = matchPlace(writtenPlace, places);
  const target = pair.current && pair.next ? pair.next.startsAt : focus.startsAt;
  const countdown = countdownLabel(nowMinutes, target);
  return (
    <section className="max-w-xl rounded-[28px] bg-[#121110] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-[#f7f3ec]">
      <p className="text-sm uppercase tracking-[0.14em] text-[#f7f3ec]/70">{pair.current ? "En ce moment" : "Prochain moment"}</p>
      <p className="mt-3 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{formatSlotTime(focus.startsAt).replace(":", "h")}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">{focus.title}</h2>
      {writtenPlace ? <p className="mt-2 text-lg text-[#d9d4cc]">{writtenPlace}</p> : null}
      {weddingDay ? <p className="mt-4 text-2xl font-medium tabular-nums">{countdown === "C'est l'heure" ? countdown : `Dans ${countdown}`}</p> : null}
      {pair.current && pair.next ? (
        <p className="mt-2 text-lg text-[#f7f3ec]/80">
          Ensuite · {formatSlotTime(pair.next.startsAt).replace(":", "h")} {pair.next.title}
        </p>
      ) : null}
      {place ? <Itinerary {...place} light /> : null}
      {canControl ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {[-15, 15].map((minutes) => (
            <button
              key={minutes}
              type="button"
              disabled={pendingId === focus.id}
              onClick={() => onMove(focus, minutes)}
              className="min-h-12 rounded-full bg-white/10 px-4 text-base active:opacity-70 disabled:opacity-40"
            >
              {minutes > 0 ? `+${minutes} min` : `${minutes} min`}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
