import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { DayMap, type MapPlace } from "@/components/wedding/day-map";
import { RemoveStopButton } from "@/components/wedding/remove-stop";
import { StopForm } from "@/components/wedding/stop-form";
import { PracticalJourney } from "@/components/wedding/practical-journey";
import { WeddingPlaces } from "@/components/wedding/wedding-places";
import { knownPlaces } from "@/lib/domain/known-places";
import { factsFromJson } from "@/lib/domain/profile";
import { mapPlaces, pratiquePlaceLabels } from "@/lib/domain/map-places";
import { placeKindLabel } from "@/lib/domain/places";
import { createClient } from "@/lib/supabase/server";
import { listWeddingPlaces } from "@/server/actions/places";
import { getWeddingSpace } from "@/server/data";

export const metadata: Metadata = { title: "Carte" };

export default async function MapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const [{ data }, { data: rain }, { data: practical }, { data: slice }] = await Promise.all([
    supabase.from("wedding_stops").select("*").eq("wedding_id", id).order("sort_order").order("starts_at"),
    supabase.from("rain_plans").select("active").eq("wedding_id", id).maybeSingle(),
    supabase.from("wedding_practical").select("ceremony_address, reception_address, partner_one_phone, partner_two_phone, notes").eq("wedding_id", id).maybeSingle(),
    supabase.rpc("my_profile_slice", { p_wedding: id }),
  ]);
  const { data: rainStops } = rain?.active
    ? await supabase.from("rain_stops").select("id, label, address").eq("wedding_id", id).order("sort_order")
    : { data: [] };
  const rainy = Boolean(rain?.active && (rainStops ?? []).length > 0);
  const stops = [...(rainy
    ? (rainStops ?? []).map((stop) => ({ id: stop.id, label: stop.label, address: stop.address, starts_at: null as string | null }))
    : (data ?? []))].sort((a, b) => (a.starts_at ?? "99:99").localeCompare(b.starts_at ?? "99:99"));
  const facts = factsFromJson(slice);
  const ceremony = facts.ceremony_address || practical?.ceremony_address || "";
  const reception = facts.reception_address || practical?.reception_address || "";
  const stored = await listWeddingPlaces(id);
  const textPlaces = mapPlaces({
    ceremony,
    ceremonyTime: facts.ceremony_time || null,
    reception,
    receptionTime: facts.dinner_time || null,
    stops: stops.map((stop) => ({ label: stop.label, address: stop.address, time: stop.starts_at })),
  });
  const places = mergeStoredPlaces(stored.places, textPlaces);
  const hiddenKinds = pratiquePlaceLabels(ceremony, reception);
  const known = knownPlaces({
    venueName: space.wedding.venue_name,
    venueCity: space.wedding.venue_city,
    ceremony,
    reception,
    stops,
    stored: stored.places,
  });
  const storedLabels = new Set(stored.places.map((place) => place.label.trim().toLowerCase()));
  const extras = known.filter((label) => !storedLabels.has(label.toLowerCase()));
  const couple = space.role === "couple" || space.actingAsCouple;
  return (
    <div className="grid gap-4">
      {couple ? (
        <Card>
          <h2 className="font-serif text-3xl font-normal tracking-tight text-ink">Le lieu</h2>
          <p className="mt-1 mb-6 text-sm text-muted">Quatre étapes. L&apos;adresse saisie ici est celle de la carte.</p>
          <PracticalJourney
            weddingId={id}
            facts={{ ...facts, ceremony_address: facts.ceremony_address || ceremony }}
            phones={{ one: practical?.partner_one_phone ?? "", two: practical?.partner_two_phone ?? "" }}
            notes={practical?.notes ?? ""}
          />
        </Card>
      ) : null}
      <Card>
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">{rain?.active ? "Carte · plan pluie" : "Carte du jour"}</h1>
        <p className="mt-1 text-sm text-muted">
          {rain?.active
            ? "Le plan pluie remplace les lieux prévus. On peut le retirer."
            : "Les adresses saisies, le fond IGN et le temps de trajet entre chaque lieu."}
        </p>
        <div className="mt-4">
          <DayMap places={places} />
        </div>
        <div className="mt-6">
          <WeddingPlaces weddingId={id} places={stored.places} extras={extras} canEdit={couple} pending={stored.pending} />
        </div>
      </Card>
      {stops.map((stop) => {
        const time = stop.starts_at ? stop.starts_at.slice(0, 5) : "";
        const duplicate = hiddenKinds.has(stop.label.trim().toLowerCase());
        return (
          <Card key={stop.id} className={duplicate ? "space-y-3 opacity-60" : "space-y-3"}>
            <p className="text-xs text-muted">{time || "Heure à confirmer"}{duplicate ? " · déjà dans Pratique" : ""}</p>
            <p className="text-lg font-medium">{stop.label}</p>
            <p className="text-sm">{stop.address}</p>
            {duplicate && space.actingAsCouple && !rainy ? <RemoveStopButton weddingId={id} stopId={stop.id} /> : null}
          </Card>
        );
      })}
      {space.actingAsCouple ? <StopForm weddingId={id} /> : null}
    </div>
  );
}

function mergeStoredPlaces(
  stored: { kind: "ceremony" | "reception" | "lodging" | "preparation"; label: string; latitude: number; longitude: number }[],
  textPlaces: MapPlace[],
): MapPlace[] {
  const counts = new Map<string, number>();
  const pinned: MapPlace[] = stored.map((place) => {
    const seen = (counts.get(place.kind) ?? 0) + 1;
    counts.set(place.kind, seen);
    const base = placeKindLabel(place.kind);
    return {
      label: seen > 1 ? `${base} ${seen}` : base,
      address: place.label,
      latitude: place.latitude,
      longitude: place.longitude,
    };
  });
  const kinds = new Set(stored.map((place) => place.kind));
  const covered = new Set(stored.map((place) => place.label.trim().toLowerCase()));
  const rest = textPlaces.filter((place) => {
    if (kinds.has("ceremony") && place.label === "Cérémonie") return false;
    if (kinds.has("reception") && place.label === "Réception") return false;
    return !covered.has(place.address.trim().toLowerCase());
  });
  return [...pinned, ...rest];
}
