import type { Metadata } from "next";
import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { JourCache } from "@/components/wedding/jour-cache";
import { formatWeddingDay, weddingTitle } from "@/lib/domain/format";
import { WeddingTeamContacts, tradeLabel } from "@/components/wedding/wedding-team-contacts";
import { createClient } from "@/lib/supabase/server";
import { getWeddingSpace, listTimeline } from "@/server/data";
import { photographerTrade, tradeFromVendor } from "@/trades";

export const metadata: Metadata = { title: "Jour J" };

export default async function WeddingDayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const supabase = await createClient();
  const vendorId = space.session.vendor?.id;
  const couple = space.role === "couple" || space.actingAsCouple;
  const trade = couple ? photographerTrade : tradeFromVendor(space.session.vendor);
  const shots = trade.day.shotList ?? [];
  const [slots, directoryResult, crewResult, assignmentResult] = await Promise.all([
    listTimeline(id, space.session.userId),
    supabase.rpc("wedding_directory", { p_wedding_id: id }),
    vendorId
      ? supabase.from("crew_members").select("name, role, phone").eq("vendor_id", vendorId).eq("active", true)
      : Promise.resolve({ data: [] }),
    vendorId ? supabase.from("crew_assignments").select("member_id").eq("wedding_id", id) : Promise.resolve({ data: [] }),
  ]);
  const directory = directoryResult.data;
  const crew = crewResult.data;
  const assignedIds = [...new Set((assignmentResult.data ?? []).map((row) => row.member_id))];
  const { data: assignedCrew } = assignedIds.length
    ? await supabase.from("crew_members").select("name, role").in("id", assignedIds)
    : { data: [] };
  const shooter = (assignedCrew ?? [])[0] ?? null;
  const missionStart = slots[0]?.startsAt?.slice(0, 5).replace(":", " h ").replace(" h 00", " h") ?? null;
  const missionEnd = slots.at(-1)?.startsAt?.slice(0, 5).replace(":", " h ").replace(" h 00", " h") ?? null;
  const contacts = [
    ...(directory ?? []).map((person) => ({
      name: person.business_name || person.full_name || "Contact",
      role: person.member_role === "couple" ? "Mariés" : tradeLabel(person.category, "Prestataire"),
      phone: person.phone,
    })),
    ...(crew ?? []).map((person) => ({ name: person.name, role: person.role || trade.labels.crewFallbackRole, phone: person.phone || null })),
  ];
  const name = weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={couple ? "/espace" : `/mariage/${id}`} label={couple ? "Accueil" : "Fiche jour J"} />
        </header>
        <div className="heading day-head">
          <div>
            <h1>{name}</h1>
            <p>
              {formatWeddingDay(space.wedding.wedding_date)} · {space.wedding.venue_name || "Lieu à préciser"}
            </p>
          </div>
          <div className="links">
            <span className="plain">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12l4 4L19 6" />
              </svg>
              Disponible hors connexion
            </span>
          </div>
        </div>
        <JourCache
          weddingId={id}
          weddingDate={space.wedding.wedding_date}
          slots={slots.map((slot) => ({ startsAt: slot.startsAt, title: slot.title, place: slot.place }))}
        />
        <div className="weather">
          {trade.day.goldenHour ? (
            <div>
              <span>Heure dorée</span>
              <b>À confirmer sur place</b>
            </div>
          ) : null}
          <div>
            <span>Météo · enregistrée le jour J</span>
            <b>À relever</b>
          </div>
        </div>
        <div className="day-grid">
          <div className="day-col">
            <section className="day-plan">
              <h2>Déroulé</h2>
              {slots.length === 0 ? <p className="muted">Le déroulé apparaîtra ici.</p> : null}
              {slots.map((slot) => (
                <div className="row" key={slot.id}>
                  <span className="time">{slot.startsAt.slice(0, 5)}</span>
                  <span className="grow">{slot.title}</span>
                </div>
              ))}
              <Link className="row" href={`/mariage/${id}/planning`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span className="grow">Planning partagé</span>
                <span className="end">›</span>
              </Link>
            </section>
            {couple ? (
              trade.day.shotList ? (
                <section>
                  <h2>Photos de groupe</h2>
                  <p className="muted">{trade.day.coupleShotNote}</p>
                </section>
              ) : null
            ) : (
              <>
                {trade.day.shotList ? (
                  <section className="day-shots">
                    <h2>
                      {trade.day.shotHeading} <span className="muted">0 / {shots.length}</span>
                    </h2>
                    {shots.map((shot) => (
                      <label className="check" key={shot}>
                        <input type="checkbox" />
                        <span>{shot}</span>
                      </label>
                    ))}
                  </section>
                ) : null}
                <section className="day-notes">
                  <h2>Notes privées</h2>
                  <textarea className="notes" aria-label="Notes privées" placeholder="Notes visibles par vous seul." />
                </section>
              </>
            )}
          </div>
          <div className="day-col">
            <section className="day-team">
              <h2>{couple ? "Contacts" : "Équipe du mariage"}</h2>
              <WeddingTeamContacts contacts={contacts} />
            </section>
            <section className="day-addresses">
              <h2>Adresses</h2>
              <div className="row">
                <span className="grow">
                  Réception
                  <span className="small">{[space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(", ") || "Lieu à préciser"}</span>
                </span>
                {space.wedding.venue_name ? (
                  <a
                    className="end"
                    href={`https://maps.google.com/?q=${encodeURIComponent([space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(" "))}`}
                  >
                    Itinéraire ›
                  </a>
                ) : null}
              </div>
              {trade.day.scoutLink ? (
                <Link className="row" href={`/mariage/${id}/reperage`}>
                  <span className="grow">Repérage du lieu</span>
                  <span className="end">{space.wedding.venue_name || "Lieu"} ›</span>
                </Link>
              ) : (
                <Link className="row" href={`/mariage/${id}/pratique`}>
                  <span className="grow">Infos du lieu</span>
                  <span className="end">{space.wedding.venue_name || "Lieu"} ›</span>
                </Link>
              )}
            </section>
            {!couple && trade.day.crewSection ? (
              <section className="day-second">
                <h2>{trade.labels.crewSection}</h2>
                {shooter ? (
                  <Link className="row" href={`/mariage/${id}/second-shooter`}>
                    <span className="grow">
                      {shooter.name}
                      <small>{shooter.role || trade.labels.crewFallbackRole}</small>
                    </span>
                    <span className="end">{missionStart && missionEnd ? `${missionStart} – ${missionEnd}` : "›"}</span>
                  </Link>
                ) : null}
                <Link className="row" href={`/mariage/${id}/second-shooter`}>
                  <span className="grow">Contrat de sous-traitance et facture</span>
                  <span className="end">›</span>
                </Link>
              </section>
            ) : null}
          </div>
        </div>
        <p className="day-retention">Cette fiche s&apos;effacera de votre téléphone 7 jours après le mariage.</p>
      </div>
    </div>
  );
}
