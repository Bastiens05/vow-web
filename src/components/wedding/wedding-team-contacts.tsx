import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";

export type TeamContact = {
  name: string;
  role: string;
  phone: string | null;
};

export function WeddingTeamContacts({ contacts }: { contacts: TeamContact[] }) {
  if (contacts.length === 0) {
    return <p className="muted">Aucun contact d&apos;équipe pour l&apos;instant.</p>;
  }
  return (
    <>
      {contacts.map((contact) => (
        <div className="row contact" key={`${contact.name}-${contact.role}`}>
          <span className="initial">{contact.name.trim().slice(0, 1).toUpperCase()}</span>
          <span className="grow">
            {contact.name}
            <span className="role">{contact.role}</span>
          </span>
          {contact.phone ? (
            <a className="call" aria-label={`Appeler ${contact.name}`} href={`tel:${contact.phone}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h3l2 5-2 2a14 14 0 0 0 5 5l2-2 5 2v3c0 2-2 3-4 2C10 18 6 14 4 7c-1-2 0-4 2-4z" />
              </svg>
            </a>
          ) : null}
        </div>
      ))}
      <p className="fine">
        Les coordonnées servent uniquement à organiser ce mariage. Informez les personnes concernées : elles peuvent demander
        l&apos;accès, la rectification ou la suppression de leurs données.
      </p>
    </>
  );
}

export function tradeLabel(category: string | null, fallback: string): string {
  return category && isVendorCategory(category) ? categoryLabel(category) : fallback;
}
