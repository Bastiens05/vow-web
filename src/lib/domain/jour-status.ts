import { clockMinutes } from "@/lib/domain/day";

export type JourTone = "en-cours" | "a-venir" | "termine";
export type JourBadge = { label: "En cours" | "À venir" | "Terminé"; tone: JourTone };

const TERMINE: JourBadge = { label: "Terminé", tone: "termine" };
const A_VENIR: JourBadge = { label: "À venir", tone: "a-venir" };
const EN_COURS: JourBadge = { label: "En cours", tone: "en-cours" };

/** Heure de Paris, de 00:00 à 23:59, sans reporter l'après-minuit au lendemain. */
export function plainParisMinutes(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return clockMinutes(`${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`);
}

/**
 * Avant l'heure : Terminé. L'étape commencée et pas encore suivie : En cours.
 * Les suivantes : À venir. 23:00 reste après 16:00.
 */
export function jourStatuses(startsAt: readonly string[], nowMinutes: number, weddingDay: boolean, daysLeft: number | null): JourBadge[] {
  if (daysLeft !== null && daysLeft < 0) return startsAt.map(() => TERMINE);
  if (!weddingDay) return startsAt.map(() => A_VENIR);
  const minutes = startsAt.map((time) => clockMinutes(time.slice(0, 5)));
  let current = -1;
  for (let index = 0; index < minutes.length; index += 1) {
    const next = minutes[index + 1];
    if (nowMinutes >= minutes[index] && (next === undefined || nowMinutes < next)) current = index;
  }
  if (current === -1) {
    const first = minutes[0] ?? 0;
    return minutes.map(() => (minutes.length > 0 && nowMinutes < first ? A_VENIR : TERMINE));
  }
  return minutes.map((_, index) => (index < current ? TERMINE : index === current ? EN_COURS : A_VENIR));
}
