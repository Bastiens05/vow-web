export const DEFAULT_MOMENTS = [
  "Préparatifs",
  "Arrivée à la cérémonie",
  "Échange des vœux",
  "Sortie de cérémonie",
  "Cocktail",
  "Entrée des mariés",
  "Discours",
  "Pièce montée",
  "Première danse",
] as const;

export type FamilyGroup = { title: string; people: string };

export type ChosenFamily = {
  label: string;
  sideLabel: string;
  people: string[];
};

/** Two guests who share a last name become one family group. */
export function familyGroups(names: readonly string[]): FamilyGroup[] {
  const buckets = new Map<string, string[]>();
  for (const raw of names) {
    const name = raw.trim().replace(/\s+/g, " ");
    const parts = name.split(" ");
    if (parts.length < 2) continue;
    const last = parts[parts.length - 1]?.toLocaleLowerCase("fr") ?? "";
    if (last.length < 2) continue;
    const list = buckets.get(last) ?? [];
    list.push(name);
    buckets.set(last, list);
  }
  const groups: FamilyGroup[] = [];
  for (const [, people] of buckets) {
    if (people.length < 2) continue;
    const label = people[0]?.split(" ").at(-1) ?? "";
    groups.push({ title: `Famille ${label}`, people: people.join(", ") });
  }
  return groups.sort((a, b) => a.title.localeCompare(b.title, "fr"));
}

/** Manual families come first. A shared name is skipped when those guests are already grouped. */
export function proposedGroups(names: readonly string[], chosen: readonly ChosenFamily[]): FamilyGroup[] {
  const taken = new Set(chosen.flatMap((family) => family.people.map((person) => person.trim().toLocaleLowerCase("fr"))));
  const manual = chosen
    .filter((family) => family.people.length > 0 && family.label.trim())
    .map((family) => ({
      title: `${family.label.trim()} · ${family.sideLabel}`,
      people: family.people.join(", "),
    }));
  const guessed = familyGroups(names.filter((name) => !taken.has(name.trim().toLocaleLowerCase("fr"))));
  return [...manual, ...guessed];
}

export function moveOrder(ids: readonly string[], id: string, direction: -1 | 1): string[] {
  const next = [...ids];
  const index = next.indexOf(id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= next.length) return next;
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item ?? id);
  return next;
}
