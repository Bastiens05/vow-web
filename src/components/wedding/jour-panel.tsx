import Link from "next/link";
import { DayFrieze, PlaceLink } from "@/components/wedding/day-frieze";
import { JourCache } from "@/components/wedding/jour-cache";
import type { SlotView } from "@/server/data";

export type JourContact = {
  id: string;
  name: string;
  trade: string;
  phone: string;
};

export function JourPanel({
  weddingId = "",
  audience,
  backHref,
  slots,
  names,
  daysLeft,
  nowMinutes,
  contacts,
  venue,
  messageHref,
  messageLabel,
}: {
  weddingId?: string;
  audience: string;
  backHref: string;
  slots: SlotView[];
  names: Map<string, string>;
  daysLeft: number | null;
  nowMinutes: number;
  contacts: JourContact[];
  venue: string;
  messageHref: string;
  messageLabel: string;
}) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg bg-ivory px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] text-ink">
      <script src="/jour-cache.js" />
      <p className="text-sm text-muted">{audience}</p>
      <Link href={backHref} className="inline-flex min-h-11 items-center text-sm text-muted underline">
        Retour à la préparation
      </Link>
      {weddingId ? (
        <JourCache
          weddingId={weddingId}
          slots={slots.map((slot) => ({ startsAt: slot.startsAt, title: slot.title, place: slot.place }))}
          places={venue ? [{ label: "Lieu", address: venue }] : []}
          contacts={contacts.map((person) => ({ name: person.name, trade: person.trade, phone: person.phone }))}
        />
      ) : null}
      <div className="mt-4">
        <DayFrieze slots={slots} names={names} weddingDay={daysLeft === 0} nowMinutes={nowMinutes} daysLeft={daysLeft} canAdd={false} />
      </div>
      <section className="mt-8">
        <h2 className="text-sm uppercase tracking-[0.16em] text-muted">Contacts</h2>
        <ul className="mt-3 grid gap-2">
          {contacts.length === 0 ? <li className="text-sm text-muted">Aucun prestataire dans le cercle.</li> : null}
          {contacts.map((person) => (
            <li key={person.id} className="flex min-h-11 items-center justify-between gap-3">
              <span>
                <span className="block">{person.name}</span>
                <span className="text-sm text-muted">{person.trade}</span>
              </span>
              {person.phone ? (
                <a className="inline-flex min-h-11 items-center rounded-full border border-line px-4" href={`tel:${person.phone}`}>
                  Appeler
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      {venue ? (
        <section className="mt-8">
          <h2 className="text-sm uppercase tracking-[0.16em] text-muted">Lieu</h2>
          <PlaceLink label={venue} />
        </section>
      ) : null}
      <Link href={messageHref} className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink text-base text-ivory">
        {messageLabel}
      </Link>
    </div>
  );
}
