export type CalEvent = {
  uid: string;
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
};

function fold(value: string): string {
  return value.replaceAll(/\r?\n/g, " ").replaceAll("\\", "\\\\").replaceAll(",", "\\,").replaceAll(";", "\\;");
}

function stamp(value: string, allDay: boolean): string {
  if (allDay) return value.replaceAll("-", "").slice(0, 8);
  return value.replaceAll("-", "").replaceAll(":", "");
}

export function utcDateStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chars = [...line];
  const parts: string[] = [];
  let current = "";
  let limit = 75;
  for (const char of chars) {
    const next = current + char;
    if (encoder.encode(next).length > limit) {
      parts.push(current);
      current = char;
      limit = 74;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts.join("\r\n ");
}

export function renderIcs(events: CalEvent[], now = new Date()): string {
  const dtstamp = utcDateStamp(now);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RINGLINK//Calendrier//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${fold(event.uid)}`,
      `DTSTAMP:${dtstamp}`,
      `SUMMARY:${fold(event.title)}`,
    );
    if (event.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${stamp(event.start, true)}`);
    } else {
      lines.push(`DTSTART:${stamp(event.start, false)}`);
      lines.push(`DTEND:${stamp(event.end ?? event.start, false)}`);
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function parseEvents(value: unknown): CalEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.uid !== "string" || typeof row.title !== "string" || typeof row.start !== "string") return [];
    return [
      {
        uid: row.uid,
        title: row.title,
        start: row.start,
        end: typeof row.end === "string" ? row.end : null,
        allDay: row.allDay === true,
      },
    ];
  });
}
