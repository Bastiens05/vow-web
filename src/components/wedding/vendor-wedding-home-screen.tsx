import Link from "next/link";
import { MqBack } from "@/components/studio/mq-back";
import { WeddingTeamContacts, type TeamContact } from "@/components/wedding/wedding-team-contacts";
import { formatWeddingDay, weddingTitle } from "@/lib/domain/format";

export function VendorWeddingHomeScreen({
  weddingId,
  partnerOne,
  partnerTwo,
  weddingDate,
  venueName,
  contacts = [],
  calendarHref = "/reglages?v=agenda",
}: {
  weddingId: string;
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string;
  venueName: string;
  category: string | null;
  contacts?: TeamContact[];
  calendarHref?: string;
}) {
  const name = weddingTitle(partnerOne, partnerTwo);
  return (
    <div className="mq-saison">
      <div className="wrap">
        <header className="top">
          <MqBack href="/mariages" label="Ma saison" />
        </header>
        <div className="heading">
          <div>
            <h1>{name}</h1>
            <p>
              {formatWeddingDay(weddingDate)} · {venueName || "Lieu à préciser"}
            </p>
          </div>
          <div className="links">
            <Link className="btn primary" href={`/mariage/${weddingId}/jour`}>
              Fiche jour J
            </Link>
          </div>
        </div>
        <ol className="status" aria-label="Statut du mariage">
          <li className="done">Prospect</li>
          <li className="done current">Signé</li>
          <li>Jour J</li>
          <li>Livraison</li>
        </ol>
        <div className="two">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="wedding-photo" src="/mockup/couple.jpg" alt={name} />
            <Link className="row" href={`/dossiers?mariage=${weddingId}`}>
              <span className="grow">
                Dossiers
                <small>Devis, contrat et signature</small>
              </span>
              <span className="end">›</span>
            </Link>
            <Link className="row" href={`/mariage/${weddingId}/galerie`}>
              <span className="grow">
                Livraisons
                <small>Galerie, retouches et album</small>
              </span>
              <span className="end">›</span>
            </Link>
          </div>
          <div>
            <section>
              <h2>Préparation</h2>
              <Link className="row" href={`/mariage/${weddingId}/planning`}>
                <span className="grow">Planning partagé</span>
                <span className="end">›</span>
              </Link>
              <Link className="row" href={`/mariage/${weddingId}/reperage`}>
                <span className="grow">Repérage du lieu</span>
                <span className="end">{venueName || "Lieu"} ›</span>
              </Link>
              <Link className="row" href={`/mariage/${weddingId}/second-shooter`}>
                <span className="grow">
                  Second shooter
                  <small>Contrat de sous-traitance et facture</small>
                </span>
                <span className="end">›</span>
              </Link>
              <a className="row" href={calendarHref}>
                <span className="grow">Ajouter à mon agenda</span>
                <span className="end">›</span>
              </a>
            </section>
            <section style={{ marginTop: 34 }}>
              <h2>Équipe du mariage</h2>
              <WeddingTeamContacts contacts={contacts} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
