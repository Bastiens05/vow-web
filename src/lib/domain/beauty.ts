export type BeautyService = "hair" | "makeup";

export type BeautySlot = {
  id: string;
  person: string;
  service: BeautyService;
  durationMin: number;
  stylist: string;
  startsAt: string | null;
};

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

/** Last slot ends when the party leaves for the ceremony. Each service is its own line. */
export function planBackwards(depart: string, slots: readonly BeautySlot[]): BeautySlot[] {
  const endAt = minutesOf(depart);
  if (endAt === null) return slots.map((slot) => ({ ...slot }));
  const next = slots.map((slot) => ({ ...slot }));
  for (const service of ["hair", "makeup"] as const) {
    const line = next.filter((slot) => slot.service === service);
    let cursor = endAt;
    for (let index = line.length - 1; index >= 0; index -= 1) {
      const slot = line[index];
      if (!slot) continue;
      cursor -= slot.durationMin;
      slot.startsAt = clockOf(cursor);
    }
  }
  return next;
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
