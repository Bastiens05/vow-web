import Link from "next/link";
import { categoryLabel, isVendorCategory } from "@/lib/domain/categories";

export type CirclePerson = {
  userId: string;
  name: string;
  trade: string;
  href: string;
};

export function CircleBoard({
  weddingId,
  coupleName,
  people,
  canAdd = true,
}: {
  weddingId: string;
  coupleName: string;
  people: CirclePerson[];
  canAdd?: boolean;
}) {
  return (
    <section aria-label="Cercle">
      <div className="relative mx-auto h-[28rem] w-full max-w-md">
        <div className="absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-line bg-ink px-2 text-center text-ivory">
          <span className="text-[11px] uppercase tracking-[0.14em]">Couple</span>
          <span className="mt-1 text-sm font-medium leading-4">{coupleName}</span>
        </div>
        {people.map((person, index) => {
          const angle = (index / Math.max(people.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const left = 50 + Math.cos(angle) * 38;
          const top = 50 + Math.sin(angle) * 38;
          return (
            <Link
              key={person.userId}
              href={person.href}
              className="absolute flex w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-line text-sm">
                {person.name.slice(0, 1)}
              </span>
              <span className="mt-1 max-w-full truncate text-sm">{person.name}</span>
              <span className="max-w-full truncate text-xs text-muted">{person.trade}</span>
            </Link>
          );
        })}
      </div>
      {canAdd ? (
        <Link
          href={`/mariage/${weddingId}/equipe#ajouter`}
          className="mx-auto mt-2 flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-ink text-ivory"
        >
          Ajouter un prestataire
        </Link>
      ) : null}
    </section>
  );
}

/** Confirmés dans l'anneau, les autres seulement dans « Pas encore confirmé ». */
export function circlePlacement<T extends { userId: string }>(
  people: readonly T[],
  confirmed: Readonly<Record<string, string | boolean>>,
): { ring: T[]; pending: T[] } {
  const known = (id: string) => Boolean(confirmed[id]);
  return {
    ring: people.filter((person) => known(person.userId)),
    pending: people.filter((person) => !known(person.userId)),
  };
}

export function circlePeople(
  weddingId: string,
  rows: { userId: string; name: string; category: string | null }[],
): CirclePerson[] {
  const seen = new Set<string>();
  const people: CirclePerson[] = [];
  for (const row of rows) {
    if (seen.has(row.userId)) continue;
    seen.add(row.userId);
    people.push({
      userId: row.userId,
      name: row.name,
      trade: row.category && isVendorCategory(row.category) ? categoryLabel(row.category) : "Prestataire",
      href: `/mariage/${weddingId}/bulle/${row.userId}`,
    });
  }
  return people;
}
