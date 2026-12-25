export type BeautyService = "hair" | "makeup";

export type BeautySlot = {
  id: string;
  person: string;
  service: BeautyService;
  durationMin: number;
  stylist: string;
  startsAt: string | null;
};

export type ServiceOrder = "hair_then_makeup" | "makeup_then_hair";

const SERVICE_LABELS: Record<BeautyService, string> = {
  hair: "Coiffure",
  makeup: "Maquillage",
};

export function isBeautyService(value: string): value is BeautyService {
  return value === "hair" || value === "makeup";
}

export function serviceLabel(service: BeautyService): string {
  return SERVICE_LABELS[service];
}

export function minutesOf(value: string): number | null {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function clockOf(total: number): string {
  const day = 24 * 60;
  const normalized = ((total % day) + day) % day;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** Stacks one person's services, and one stylist's clients, backwards from departure. */
export function planBackwards(
  depart: string,
  slots: readonly BeautySlot[],
  order: ServiceOrder = "hair_then_makeup",
): BeautySlot[] {
  const endAt = minutesOf(depart);
  if (endAt === null) return slots.map((slot) => ({ ...slot }));
  const first = order === "hair_then_makeup" ? "hair" : "makeup";
  const ranked = slots.map((slot, index) => ({ slot, index, rank: slot.service === first ? 0 : 1 }));
  ranked.sort((a, b) => b.rank - a.rank || b.index - a.index);
  const personEnd = new Map<string, number>();
  const stylistEnd = new Map<string, number>();
  const starts = new Map<string, string>();
  for (const item of ranked) {
    const person = item.slot.person.trim().toLocaleLowerCase("fr");
    const stylist = item.slot.stylist.trim().toLocaleLowerCase("fr");
    let end = endAt;
    if (person && personEnd.has(person)) end = Math.min(end, personEnd.get(person) ?? end);
    if (stylist && stylistEnd.has(stylist)) end = Math.min(end, stylistEnd.get(stylist) ?? end);
    const start = end - item.slot.durationMin;
    starts.set(item.slot.id, clockOf(start));
    if (person) personEnd.set(person, start);
    if (stylist) stylistEnd.set(stylist, start);
  }
  return slots.map((slot) => ({ ...slot, startsAt: starts.get(slot.id) ?? null }));
}

export type Overlap = { person: string; message: string };

export function findOverlaps(slots: readonly BeautySlot[]): Overlap[] {
  const timed = slots.flatMap((slot) => {
    if (!slot.startsAt) return [];
    const start = minutesOf(slot.startsAt);
    if (start === null) return [];
    return [{ ...slot, start, end: start + slot.durationMin }];
  });
  const found: Overlap[] = [];
  for (let left = 0; left < timed.length; left += 1) {
    for (let right = left + 1; right < timed.length; right += 1) {
      const a = timed[left];
      const b = timed[right];
      if (!a || !b || a.end <= b.start || b.end <= a.start) continue;
      const samePerson = a.person.trim().toLocaleLowerCase("fr") === b.person.trim().toLocaleLowerCase("fr") && a.person.trim() !== "";
      const sameStylist = a.stylist.trim() !== "" && a.stylist.trim().toLocaleLowerCase("fr") === b.stylist.trim().toLocaleLowerCase("fr");
      if (!samePerson && !sameStylist) continue;
      const who = samePerson ? a.person : a.stylist;
      found.push({
        person: who,
        message: `${who} : ${serviceLabel(a.service)} et ${serviceLabel(b.service)} se chevauchent.`,
      });
    }
  }
  return found;
}
