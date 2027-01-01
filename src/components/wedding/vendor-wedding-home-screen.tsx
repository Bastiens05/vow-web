import Image from "next/image";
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
  signed = false,
  coupleJoined = false,
}: {
  weddingId: string;
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string | null;
  venueName: string;
  category: string | null;
  contacts?: TeamContact[];
  calendarHref?: string;
  signed?: boolean;
  coupleJoined?: boolean;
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
            {coupleJoined ? null : (
              <Link className="btn primary" href={`/mariage/${weddingId}/inviter`}>
                Inviter le couple
              </Link>
            )}
            <Link className="btn" href={`/dossiers?mariage=${weddingId}`}>
              Devis et factures
            </Link>
            <Link className="btn" href={`/mariage/${weddingId}/documents`}>
              Documents
            </Link>
            <Link className="btn" href={`/mariage/${weddingId}/jour`}>
              Fiche jour J
            </Link>
          </div>
        </div>
        <ol className="status" aria-label="Statut du mariage">
          <li className="done">Prospect</li>
          <li className={signed ? "done current" : "current"}>{signed ? "Signé" : "En cours"}</li>
          <li>Jour J</li>
          <li>Livraison</li>
        </ol>
        <div className="two">
          <div>
            <Image className="wedding-photo" src="/mockup/couple.jpg" alt={name} width={1200} height={800} sizes="(max-width: 899px) 100vw, 52vw" />
            <Link className="row" href={`/dossiers?mariage=${weddingId}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h7l2 3h9v11H3z" />
              </svg>
              <span className="grow">
                Devis et factures
                <small>Devis, contrat et signature</small>
              </span>
              <span className="end">›</span>
            </Link>
            <Link className="row" href={`/mariage/${weddingId}/documents`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h9l4 4v14H6z" />
                <path d="M9 15c1.5-2 3-2 4.5 0s2 .5 2.5-.5" />
              </svg>
              <span className="grow">
                Documents
                <small>Contrats et pièces du mariage</small>
              </span>
              <span className="end">›</span>
            </Link>
            <Link className="row" href={`/mariage/${weddingId}/galerie`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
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
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span className="grow">Planning partagé</span>
                <span className="end">›</span>
              </Link>
              <Link className="row" href={`/mariage/${weddingId}/reperage`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                <span className="grow">Repérage du lieu</span>
                <span className="end">{venueName || "Lieu"} ›</span>
              </Link>
              <Link className="row" href={`/mariage/${weddingId}/second-shooter`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
                <span className="grow">
                  Second shooter
                  <small>Contrat de sous-traitance et facture</small>
                </span>
                <span className="end">›</span>
              </Link>
              <a className="row" href={calendarHref}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M7 3v4M17 3v4M3 11h18" />
                </svg>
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
