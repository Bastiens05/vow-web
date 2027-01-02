import { formatWeekday, todayIso } from "@/lib/domain/format";

/** Caption under the vendor greeting, e.g. « Photographe · samedi 2 janvier ». */
export function vendorHomeCaption(role: string, isoDate = todayIso()): string {
  const trade = role.trim() || "Prestataire";
  const weekday = formatWeekday(isoDate);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!weekday || !match) return trade;
  const dayMonth = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
  return `${trade} · ${weekday} ${dayMonth}`;
}
