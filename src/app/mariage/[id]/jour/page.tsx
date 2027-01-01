import type { Metadata } from "next";
import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { JourCache } from "@/components/wedding/jour-cache";
import { formatLongDate, weddingTitle } from "@/lib/domain/format";
import { getWeddingSpace, listTimeline } from "@/server/data";

export const metadata: Metadata = { title: "Jour J" };

const SHOTS = ["Famille de la mariée", "Famille du marié", "Les témoins", "Les grands-parents", "Tous les invités"];

export default async function WeddingDayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const space = await getWeddingSpace(id);
  const slots = await listTimeline(id, space.session.userId);
  const couple = space.role === "couple" || space.actingAsCouple;
  const name = weddingTitle(space.wedding.partner_one_name, space.wedding.partner_two_name);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href={couple ? "/espace" : `/mariage/${id}`} label={couple ? "Accueil" : "Fiche jour J"} />
          <span className="plain">Disponible hors connexion</span>
        </header>
        <div className="heading day-head">
          <div>
            <h1>{name}</h1>
            <p>
              {formatLongDate(space.wedding.wedding_date)} · {space.wedding.venue_name || "Lieu à préciser"}
            </p>
          </div>
        </div>
        <JourCache
          weddingId={id}
          weddingDate={space.wedding.wedding_date}
          slots={slots.map((slot) => ({ startsAt: slot.startsAt, title: slot.title, place: slot.place }))}
        />
        <div className="weather">
          <div>
            <span>Heure dorée</span>
            <b>À confirmer sur place</b>
          </div>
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
                <span className="grow">Planning partagé</span>
                <span className="end">›</span>
              </Link>
            </section>
            {couple ? (
              <section>
                <h2>Photos de groupe</h2>
                <p className="muted">La liste est tenue avec le photographe.</p>
              </section>
            ) : (
              <>
                <section className="day-shots">
                  <h2>
                    Photos à prendre <span className="muted">0 / {SHOTS.length}</span>
                  </h2>
                  {SHOTS.map((shot) => (
                    <label className="check" key={shot}>
                      <input type="checkbox" />
                      <span>{shot}</span>
                    </label>
                  ))}
                </section>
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
              <p className="muted">Les coordonnées servent uniquement à organiser ce mariage.</p>
            </section>
            <section className="day-addresses">
              <h2>Adresses</h2>
              <div className="row">
                <span className="grow">
                  Réception
                  <small>{[space.wedding.venue_name, space.wedding.venue_city].filter(Boolean).join(", ") || "Lieu à préciser"}</small>
                </span>
              </div>
              <Link className="row" href={`/mariage/${id}/reperage`}>
                <span className="grow">Repérage du lieu</span>
                <span className="end">{space.wedding.venue_name || "Lieu"} ›</span>
              </Link>
            </section>
            {!couple ? (
              <section className="day-second">
                <h2>Second shooter</h2>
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
